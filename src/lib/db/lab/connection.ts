import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq } from "drizzle-orm";
import { masterDb } from "@/lib/db/master";
import { dbConnections } from "@/lib/db/master/schema";
import * as labSchema from "./schema";

// ============================================
// Dynamic Lab Database Connection Factory
// ============================================
// Each lab has its own PostgreSQL database.
// This factory creates/caches Drizzle instances per lab.

const labPools = new Map<string, Pool>();

/**
 * Get or create a database connection for a specific lab.
 * Uses the pooler_url if available (better for serverless),
 * otherwise falls back to connection_string.
 */
export async function getLabDb(labId: string) {
    // Check cache first
    if (labPools.has(labId)) {
        const pool = labPools.get(labId)!;
        return drizzle(pool, { schema: labSchema });
    }

    // Fetch the connection info from master DB
    const [connection] = await masterDb
        .select()
        .from(dbConnections)
        .where(eq(dbConnections.labId, labId))
        .limit(1);

    if (!connection) {
        throw new Error(`No database connection found for lab: ${labId}`);
    }

    if (connection.status !== "active") {
        throw new Error(
            `Database connection for lab ${labId} is not active (status: ${connection.status})`
        );
    }

    // Prefer pooler URL for better serverless performance
    const connectionUrl = connection.poolerUrl || connection.connectionString;

    const pool = new Pool({
        connectionString: connectionUrl,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
    });

    labPools.set(labId, pool);
    return drizzle(pool, { schema: labSchema });
}

/**
 * Close a specific lab connection (used when removing a lab).
 */
export async function closeLabConnection(labId: string) {
    const pool = labPools.get(labId);
    if (pool) {
        await pool.end();
        labPools.delete(labId);
    }
}

/**
 * Test if a database connection string is valid.
 */
export async function testDbConnection(
    connectionString: string
): Promise<{ success: boolean; error?: string }> {
    const pool = new Pool({
        connectionString,
        max: 1,
        connectionTimeoutMillis: 5000,
    });

    try {
        const client = await pool.connect();
        await client.query("SELECT 1");
        client.release();
        await pool.end();
        return { success: true };
    } catch (error) {
        await pool.end().catch(() => { });
        return {
            success: false,
            error: error instanceof Error ? error.message : "Connection failed",
        };
    }
}

export { labSchema };
