import "server-only";
import { stackServerApp } from "@/lib/stack/server";
import { redirect } from "next/navigation";
import {
    ServerMetadata,
    isPlatformOwner,
    hasLabAccess,
    canManageEmployees,
    canEditLabSettings,
    canAccessClinicalData,
    getLabRole,
} from "@/lib/auth/roles";

// ============================================
// Get current authenticated user with metadata
// ============================================
export async function getCurrentUser() {
    const user = await stackServerApp.getUser();
    if (!user) return null;

    const serverMeta = (user.serverMetadata as ServerMetadata) || null;
    return { user, serverMeta };
}

// ============================================
// Require authenticated user (redirects if not logged in)
// ============================================
export async function requireAuth() {
    const result = await getCurrentUser();
    if (!result) {
        redirect("/handler/sign-in");
    }
    return result;
}

// ============================================
// Require platform_owner role
// ============================================
export async function requirePlatformOwner() {
    const { user, serverMeta } = await requireAuth();
    if (!isPlatformOwner(serverMeta)) {
        redirect("/forbidden");
    }
    return { user, serverMeta };
}

// ============================================
// Require access to a specific lab
// ============================================
export async function requireLabAccess(labSlug: string) {
    const { user, serverMeta } = await requireAuth();
    if (!hasLabAccess(serverMeta, labSlug)) {
        redirect("/forbidden");
    }
    const role = getLabRole(serverMeta, labSlug)!;
    return { user, serverMeta, role };
}

// ============================================
// Require lab_manager or platform_owner for a lab
// ============================================
export async function requireLabManager(labSlug: string) {
    const { user, serverMeta } = await requireAuth();
    if (!canManageEmployees(serverMeta, labSlug)) {
        redirect("/forbidden");
    }
    return { user, serverMeta };
}

// ============================================
// Require clinical data access
// ============================================
export async function requireClinicalAccess(labSlug: string) {
    const { user, serverMeta } = await requireAuth();
    if (!canAccessClinicalData(serverMeta, labSlug)) {
        redirect("/forbidden");
    }
    return { user, serverMeta };
}
