"use server";

import { eq } from "drizzle-orm";
import { masterDb, schema } from "@/lib/db/master";
import { requirePlatformOwner, requireLabManager } from "@/lib/auth/guards";
import { createSupabaseProject, deleteSupabaseProject } from "@/lib/supabase/provisioning";
import { testDbConnection, getLabDb, closeLabConnection } from "@/lib/db/lab/connection";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { deployLabSchema } from "@/lib/db/lab/migrator";


// ============================================
// Validation Schemas
// ============================================

const createLabSchema = z.object({
    name: z.string().min(2).max(255),
    slug: z
        .string()
        .min(2)
        .max(100)
        .regex(
            /^[a-z0-9-]+$/,
            "Slug deve conter apenas letras minúsculas, números e hífens"
        ),
    address: z.string().optional(),
    phone: z.string().max(20).optional(),
    email: z.string().email().optional(),
    cnpj: z.string().max(18).optional(),
});

const updateLabSchema = z.object({
    name: z.string().min(2).max(255).optional(),
    address: z.string().optional(),
    phone: z.string().max(20).optional(),
    email: z.string().email().optional(),
    cnpj: z.string().max(18).optional(),
    logoUrl: z.string().url().optional(),
});

const manualDbSchema = z.object({
    connectionString: z
        .string()
        .min(10)
        .startsWith("postgresql://", "Deve começar com postgresql://"),
    poolerUrl: z.string().optional(),
});

// ============================================
// Actions
// ============================================

/**
 * List all laboratories (platform_owner only)
 */
export async function listLabs() {
    await requirePlatformOwner();

    const labs = await masterDb
        .select()
        .from(schema.laboratories)
        .orderBy(schema.laboratories.createdAt);

    return labs;
}

/**
 * Get a single laboratory by ID
 */
export async function getLabById(labId: string) {
    await requirePlatformOwner();

    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.id, labId))
        .limit(1);

    return lab || null;
}

/**
 * Get a laboratory by slug
 */
export async function getLabBySlug(slug: string) {
    const [lab] = await masterDb
        .select()
        .from(schema.laboratories)
        .where(eq(schema.laboratories.slug, slug))
        .limit(1);

    return lab || null;
}

/**
 * Create a new lab with Supabase auto-provisioning
 */
export async function createLabWithSupabase(formData: FormData) {
    await requirePlatformOwner();

    const data = createLabSchema.parse({
        name: formData.get("name"),
        slug: formData.get("slug"),
        address: formData.get("address"),
        phone: formData.get("phone"),
        email: formData.get("email"),
        cnpj: formData.get("cnpj"),
    });

    // Check slug uniqueness
    const existing = await getLabBySlug(data.slug);
    if (existing) {
        throw new Error("Slug já está em uso por outro laboratório");
    }

    // 1. Create lab record
    const [lab] = await masterDb
        .insert(schema.laboratories)
        .values({
            name: data.name,
            slug: data.slug,
            address: data.address || null,
            phone: data.phone || null,
            email: data.email || null,
            cnpj: data.cnpj || null,
        })
        .returning();

    try {
        // 2. Provision Supabase project
        const supabase = await createSupabaseProject(data.name, data.slug);

        // 3. Save connection info
        await masterDb.insert(schema.dbConnections).values({
            labId: lab.id,
            provider: "supabase",
            connectionString: supabase.connectionString,
            poolerUrl: supabase.poolerUrl,
            supabaseProjectId: supabase.projectId,
            supabaseProjectRef: supabase.projectRef,
            status: "active",
        });

        // 4. Run lab migrations on the new database
        const migrationPool = new Pool({ connectionString: supabase.connectionString, max: 1 });
        const migrationDb = drizzle(migrationPool);
        try {
            await deployLabSchema(migrationDb);
        } finally {
            await migrationPool.end();
        }

        // For now, we mark it as active
        await masterDb
            .update(schema.laboratories)
            .set({ status: "active" })
            .where(eq(schema.laboratories.id, lab.id));
    } catch (error) {
        // If provisioning fails, mark lab as suspended
        await masterDb
            .update(schema.laboratories)
            .set({ status: "suspended" })
            .where(eq(schema.laboratories.id, lab.id));
        throw error;
    }

    revalidatePath("/admin/labs");
    return lab;
}

/**
 * Create a new lab with manual PostgreSQL connection
 */
export async function createLabManual(formData: FormData) {
    await requirePlatformOwner();

    const labData = createLabSchema.parse({
        name: formData.get("name"),
        slug: formData.get("slug"),
        address: formData.get("address"),
        phone: formData.get("phone"),
        email: formData.get("email"),
        cnpj: formData.get("cnpj"),
    });

    const dbData = manualDbSchema.parse({
        connectionString: formData.get("connectionString"),
        poolerUrl: formData.get("poolerUrl") || undefined,
    });

    // Check slug uniqueness
    const existing = await getLabBySlug(labData.slug);
    if (existing) {
        throw new Error("Slug já está em uso por outro laboratório");
    }

    // Test the connection
    const testResult = await testDbConnection(dbData.connectionString);
    if (!testResult.success) {
        throw new Error(
            `Falha ao conectar ao banco de dados: ${testResult.error}`
        );
    }

    // 1. Create lab record
    const [lab] = await masterDb
        .insert(schema.laboratories)
        .values({
            name: labData.name,
            slug: labData.slug,
            address: labData.address || null,
            phone: labData.phone || null,
            email: labData.email || null,
            cnpj: labData.cnpj || null,
            status: "active",
        })
        .returning();

    // 2. Save connection info
    await masterDb.insert(schema.dbConnections).values({
        labId: lab.id,
        provider: "manual",
        connectionString: dbData.connectionString,
        poolerUrl: dbData.poolerUrl || null,
        status: "active",
    });



    // 3. Deploy schema
    const migrationPool = new Pool({ connectionString: dbData.connectionString, max: 1 });
    const migrationDb = drizzle(migrationPool);
    try {
        await deployLabSchema(migrationDb);
    } finally {
        await migrationPool.end();
    }

    revalidatePath("/admin/labs");
    return lab;
}

/**
 * Dispatcher to create a lab based on the provider
 */
export async function createLab(formData: FormData) {
    const provider = formData.get("provider");
    if (provider === "supabase") {
        return createLabWithSupabase(formData);
    } else {
        return createLabManual(formData);
    }
}

/**
 * Update lab information
 */
export async function updateLab(labId: string, formData: FormData) {
    // platform_owner can update any lab, lab_manager can update their own
    // The guard check is done in the calling component via requireLabManager
    const data = updateLabSchema.parse({
        name: formData.get("name") || undefined,
        address: formData.get("address") || undefined,
        phone: formData.get("phone") || undefined,
        email: formData.get("email") || undefined,
        cnpj: formData.get("cnpj") || undefined,
        logoUrl: formData.get("logoUrl") || undefined,
    });

    const [updated] = await masterDb
        .update(schema.laboratories)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.laboratories.id, labId))
        .returning();

    revalidatePath("/admin/labs");
    return updated;
}

/**
 * Delete a lab (platform_owner only)
 */
export async function deleteLab(labId: string) {
    await requirePlatformOwner();

    // 1. Get connection info before deleting
    const [connection] = await masterDb
        .select()
        .from(schema.dbConnections)
        .where(eq(schema.dbConnections.labId, labId))
        .limit(1);

    // 2. Cleanup resources
    try {
        if (connection) {
            // Close active connection pool
            await closeLabConnection(labId);

            // Delete Supabase project if applicable
            if (connection.provider === "supabase" && connection.supabaseProjectRef) {
                await deleteSupabaseProject(connection.supabaseProjectRef);
            }
        }
    } catch (error) {
        console.error("Error cleaning up lab resources:", error);
        // Continue with deletion even if cleanup fails
    }

    // 3. Delete lab record (cascade will handle db_connections and lab_users)
    await masterDb
        .delete(schema.laboratories)
        .where(eq(schema.laboratories.id, labId));

    revalidatePath("/admin/labs");
}
