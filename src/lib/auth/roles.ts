// ============================================
// Role Types & Constants
// ============================================

export const ROLES = {
    PLATFORM_OWNER: "platform_owner",
    LAB_MANAGER: "lab_manager",
    LAB_TECHNICIAN: "lab_technician",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

// ============================================
// Metadata Types (Stack-Auth)
// ============================================

export interface LabAssignment {
    lab_id: string;
    slug: string;
    name: string;
    role: "lab_manager" | "lab_technician";
}

/** serverMetadata — only server can read/write */
export interface ServerMetadata {
    role: Role;
    labs: LabAssignment[];
}

/** clientReadOnlyMetadata — server writes, client reads */
export interface ClientReadOnlyMetadata {
    primary_lab_slug: string | null;
    labs: LabAssignment[];
}

/** clientMetadata — client can read/write (non-sensitive) */
export interface ClientMetadata {
    theme?: "light" | "dark";
    language?: string;
}

// ============================================
// Permission Helpers
// ============================================

export function isPlatformOwner(serverMeta: ServerMetadata | null): boolean {
    return serverMeta?.role === ROLES.PLATFORM_OWNER;
}

export function isLabManager(serverMeta: ServerMetadata | null): boolean {
    return serverMeta?.role === ROLES.LAB_MANAGER;
}

export function isLabTechnician(serverMeta: ServerMetadata | null): boolean {
    return serverMeta?.role === ROLES.LAB_TECHNICIAN;
}

export function hasLabAccess(
    serverMeta: ServerMetadata | null,
    labSlug: string
): boolean {
    if (!serverMeta) return false;
    if (isPlatformOwner(serverMeta)) return true;
    return serverMeta.labs.some((lab) => lab.slug === labSlug);
}

export function getLabRole(
    serverMeta: ServerMetadata | null,
    labSlug: string
): Role | null {
    if (!serverMeta) return null;
    if (isPlatformOwner(serverMeta)) return ROLES.PLATFORM_OWNER;
    const lab = serverMeta.labs.find((l) => l.slug === labSlug);
    return lab?.role ?? null;
}

export function canManageEmployees(
    serverMeta: ServerMetadata | null,
    labSlug: string
): boolean {
    if (!serverMeta) return false;
    if (isPlatformOwner(serverMeta)) return true;
    const lab = serverMeta.labs.find((l) => l.slug === labSlug);
    return lab?.role === ROLES.LAB_MANAGER;
}

export function canEditLabSettings(
    serverMeta: ServerMetadata | null,
    labSlug: string
): boolean {
    if (!serverMeta) return false;
    if (isPlatformOwner(serverMeta)) return true;
    const lab = serverMeta.labs.find((l) => l.slug === labSlug);
    return lab?.role === ROLES.LAB_MANAGER;
}

export function canAccessClinicalData(
    serverMeta: ServerMetadata | null,
    labSlug: string
): boolean {
    if (!serverMeta) return false;
    if (isPlatformOwner(serverMeta)) return true;
    return serverMeta.labs.some((l) => l.slug === labSlug);
}
