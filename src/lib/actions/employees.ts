"use server";

import { eq, and } from "drizzle-orm";
import { masterDb, schema } from "@/lib/db/master";
import { stackServerApp } from "@/lib/stack/server";
import {
    requirePlatformOwner,
    requireLabManager,
    getCurrentUser,
} from "@/lib/auth/guards";
import {
    ServerMetadata,
    ClientReadOnlyMetadata,
    LabAssignment,
} from "@/lib/auth/roles";
import { z } from "zod";
import { revalidatePath } from "next/cache";

// ============================================
// Validation Schemas
// ============================================

const inviteEmployeeSchema = z.object({
    email: z.string().email("Email inválido"),
    displayName: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
    role: z.enum(["lab_manager", "lab_technician"]),
    labId: z.string().uuid(),
});

// ============================================
// Helpers — Sync metadata
// ============================================

/**
 * Synchronize Stack-Auth metadata for a user based on their lab_users records.
 * This is the single source of truth flow:
 *   master DB lab_users → Stack-Auth metadata
 */
async function syncUserMetadata(stackAuthUserId: string) {
    // Get all active lab assignments from master DB
    const assignments = await masterDb
        .select({
            labId: schema.labUsers.labId,
            role: schema.labUsers.role,
            labName: schema.laboratories.name,
            labSlug: schema.laboratories.slug,
        })
        .from(schema.labUsers)
        .innerJoin(
            schema.laboratories,
            eq(schema.labUsers.labId, schema.laboratories.id)
        )
        .where(
            and(
                eq(schema.labUsers.stackAuthUserId, stackAuthUserId),
                eq(schema.labUsers.status, "active")
            )
        );

    const labs: LabAssignment[] = assignments.map((a) => ({
        lab_id: a.labId,
        slug: a.labSlug,
        name: a.labName,
        role: a.role as "lab_manager" | "lab_technician",
    }));

    // Determine the primary lab (first one if multiple)
    const primaryLabSlug = labs.length > 0 ? labs[0].slug : null;

    // Determine the top-level role
    const hasManager = labs.some((l) => l.role === "lab_manager");
    const topRole = hasManager ? "lab_manager" : "lab_technician";

    // Get the user from Stack-Auth
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const user = await (stackServerApp as any).getUser(stackAuthUserId);
    if (!user) return;

    // Update serverMetadata (sensitive — server only)
    const serverMeta: ServerMetadata = {
        role: topRole,
        labs,
    };

    // Update clientReadOnlyMetadata (server writes, client reads)
    const clientReadOnlyMeta: ClientReadOnlyMetadata = {
        primary_lab_slug: primaryLabSlug,
        labs,
    };

    await user.update({
        serverMetadata: serverMeta,
        clientReadOnlyMetadata: clientReadOnlyMeta,
    });
}

// ============================================
// Actions
// ============================================

/**
 * List employees for a specific lab
 */
export async function listLabEmployees(labSlug: string) {
    // Check access: platform_owner or lab_manager of this lab
    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("Not authenticated");

    const { serverMeta } = currentUser;

    const isPO = serverMeta?.role === "platform_owner";
    const isManager = serverMeta?.labs.some(
        (l) => l.slug === labSlug && l.role === "lab_manager"
    );

    if (!isPO && !isManager) {
        throw new Error("Sem permissão para listar funcionários deste laboratório");
    }

    // Get the lab
    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.slug, labSlug))
        .limit(1);

    if (!lab) throw new Error("Laboratório não encontrado");

    // Get all users linked to this lab
    const employees = await masterDb
        .select()
        .from(schema.labUsers)
        .where(eq(schema.labUsers.labId, lab.id))
        .orderBy(schema.labUsers.invitedAt);

    // Enrich with Stack-Auth user data
    const enriched = await Promise.all(
        employees.map(async (emp) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const stackUser = await (stackServerApp as any).getUser(
                    emp.stackAuthUserId,
                );
                return {
                    ...emp,
                    displayName: stackUser?.displayName || "Unknown",
                    email: stackUser?.primaryEmail || "Unknown",
                };
            } catch {
                return {
                    ...emp,
                    displayName: "Unknown",
                    email: "Unknown",
                };
            }
        })
    );

    return enriched;
}

/**
 * Invite a new employee to a lab.
 * Flow: create user in Stack-Auth → save to master DB → sync metadata
 */
export async function inviteEmployee(formData: FormData) {
    const data = inviteEmployeeSchema.parse({
        email: formData.get("email"),
        displayName: formData.get("displayName"),
        role: formData.get("role"),
        labId: formData.get("labId"),
    });

    // Check permission
    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.id, data.labId))
        .limit(1);

    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabManager(lab.slug);

    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("Not authenticated");

    // 1. Create user in Stack-Auth (or find existing)
    let stackUser;
    try {
        // Try to find existing user by email
        const users = await stackServerApp.listUsers();
        stackUser = users.find(
            (u: { primaryEmail: string | null }) => u.primaryEmail === data.email
        );

        if (!stackUser) {
            // Create new user
            stackUser = await stackServerApp.createUser({
                primaryEmail: data.email,
                displayName: data.displayName,
                primaryEmailAuthEnabled: true,
            });
        }
    } catch (error) {
        throw new Error(
            `Erro ao criar/buscar usuário no Stack-Auth: ${error instanceof Error ? error.message : "Unknown error"}`
        );
    }

    // 2. Check if user is already linked to this lab
    const [existing] = await masterDb
        .select()
        .from(schema.labUsers)
        .where(
            and(
                eq(schema.labUsers.stackAuthUserId, stackUser.id),
                eq(schema.labUsers.labId, data.labId)
            )
        )
        .limit(1);

    if (existing) {
        if (existing.status === "removed") {
            // Reactivate
            await masterDb
                .update(schema.labUsers)
                .set({
                    role: data.role,
                    status: "active",
                    acceptedAt: new Date(),
                })
                .where(eq(schema.labUsers.id, existing.id));
        } else {
            throw new Error("Funcionário já está vinculado a este laboratório");
        }
    } else {
        // 3. Save link in master DB
        await masterDb.insert(schema.labUsers).values({
            stackAuthUserId: stackUser.id,
            labId: data.labId,
            role: data.role,
            invitedBy: currentUser.user.id,
            status: "active",
            acceptedAt: new Date(),
        });
    }

    // 4. Sync metadata to Stack-Auth
    await syncUserMetadata(stackUser.id);

    revalidatePath(`/${lab.slug}/employees`);
    revalidatePath("/admin");
    return { success: true };
}

/**
 * Update an employee's role in a lab
 */
export async function updateEmployeeRole(
    labUserId: string,
    newRole: "lab_manager" | "lab_technician"
) {
    const [labUser] = await masterDb
        .select()
        .from(schema.labUsers)
        .where(eq(schema.labUsers.id, labUserId))
        .limit(1);

    if (!labUser) throw new Error("Funcionário não encontrado");

    // Get lab slug for permission check
    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.id, labUser.labId))
        .limit(1);

    if (!lab) throw new Error("Laboratório não encontrado");
    await requireLabManager(lab.slug);

    // Update role
    await masterDb
        .update(schema.labUsers)
        .set({ role: newRole })
        .where(eq(schema.labUsers.id, labUserId));

    // Sync metadata
    await syncUserMetadata(labUser.stackAuthUserId);

    revalidatePath(`/${lab.slug}/employees`);
    return { success: true };
}

/**
 * Remove an employee from a lab
 */
export async function removeEmployee(labUserId: string) {
    const [labUser] = await masterDb
        .select()
        .from(schema.labUsers)
        .where(eq(schema.labUsers.id, labUserId))
        .limit(1);

    if (!labUser) throw new Error("Funcionário não encontrado");

    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.id, labUser.labId))
        .limit(1);

    if (!lab) throw new Error("Laboratório não encontrado");
    await requireLabManager(lab.slug);

    // Soft delete
    await masterDb
        .update(schema.labUsers)
        .set({ status: "removed" })
        .where(eq(schema.labUsers.id, labUserId));

    // Sync metadata (removes lab from user's assignments)
    await syncUserMetadata(labUser.stackAuthUserId);

    revalidatePath(`/${lab.slug}/employees`);
    return { success: true };
}
