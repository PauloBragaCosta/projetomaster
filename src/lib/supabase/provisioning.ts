import "server-only";

// ============================================
// Supabase Management API — Lab Provisioning
// ============================================

const SUPABASE_API_BASE = "https://api.supabase.com/v1";

interface SupabaseProject {
    id: string;
    name: string;
    organization_id: string;
    region: string;
    status: string;
    database: {
        host: string;
        version: string;
    };
}

function getSupabaseHeaders(): HeadersInit {
    const token = process.env.SUPABASE_ACCESS_TOKEN;
    if (!token) {
        throw new Error("SUPABASE_ACCESS_TOKEN is not configured");
    }
    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
}

/**
 * Create a new Supabase project for a lab.
 * Returns project details including connection info.
 */
export async function createSupabaseProject(labName: string, labSlug: string) {
    const orgId = process.env.SUPABASE_ORG_ID;
    const dbPassword = process.env.SUPABASE_DB_PASSWORD || generatePassword();

    if (!orgId) {
        throw new Error("SUPABASE_ORG_ID is not configured");
    }

    const response = await fetch(`${SUPABASE_API_BASE}/projects`, {
        method: "POST",
        headers: getSupabaseHeaders(),
        body: JSON.stringify({
            name: `lab-${labSlug}`,
            organization_id: orgId,
            db_pass: dbPassword,
            region: "sa-east-1", // São Paulo — closest to Brazil
            plan: "free", // Can be changed to "pro"
        }),
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to create Supabase project: ${error}`);
    }

    const project: SupabaseProject = await response.json();

    // Wait for the project to be ready
    const readyProject = await waitForProjectReady(project.id);

    // Build connection strings
    const host = readyProject.database.host;
    const connectionString = `postgresql://postgres:${dbPassword}@${host}:5432/postgres`;
    // Supavisor pooler URL (port 6543, transaction mode)
    const poolerUrl = `postgresql://postgres.${project.id}:${dbPassword}@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true`;

    return {
        projectId: project.id,
        projectRef: project.id,
        connectionString,
        poolerUrl,
    };
}

/**
 * Poll until the Supabase project is ready.
 */
async function waitForProjectReady(
    projectId: string,
    maxAttempts = 30,
    intervalMs = 5000
): Promise<SupabaseProject> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const response = await fetch(
            `${SUPABASE_API_BASE}/projects/${projectId}`,
            {
                headers: getSupabaseHeaders(),
            }
        );

        if (!response.ok) {
            throw new Error(`Failed to check project status: ${response.statusText}`);
        }

        const project: SupabaseProject = await response.json();

        if (project.status === "ACTIVE_HEALTHY") {
            return project;
        }

        if (
            project.status === "REMOVED" ||
            project.status === "PAUSED" ||
            project.status === "INACTIVE"
        ) {
            throw new Error(`Project entered unexpected status: ${project.status}`);
        }

        // Wait before next poll
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error(
        `Supabase project did not become ready after ${maxAttempts} attempts`
    );
}

/**
 * Delete a Supabase project (used when removing a lab).
 */
export async function deleteSupabaseProject(projectRef: string) {
    const response = await fetch(
        `${SUPABASE_API_BASE}/projects/${projectRef}`,
        {
            method: "DELETE",
            headers: getSupabaseHeaders(),
        }
    );

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to delete Supabase project: ${error}`);
    }
}

/**
 * Generate a random password for the database.
 */
function generatePassword(length = 24): string {
    const chars =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*";
    let password = "";
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    for (let i = 0; i < length; i++) {
        password += chars[array[i] % chars.length];
    }
    return password;
}
