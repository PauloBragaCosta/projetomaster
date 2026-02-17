import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// ============================================
// Master Database Connection (singleton)
// ============================================

const globalForDb = globalThis as unknown as {
    masterPool: Pool | undefined;
};

function getMasterPool(): Pool {
    if (!globalForDb.masterPool) {
        const connectionString = process.env.MASTER_DATABASE_URL;
        if (!connectionString) {
            throw new Error("MASTER_DATABASE_URL environment variable is not set");
        }
        globalForDb.masterPool = new Pool({
            connectionString,
            max: 10,
            idleTimeoutMillis: 30000,
        });
    }
    return globalForDb.masterPool;
}

export const masterDb = drizzle(getMasterPool(), { schema });

export { schema };
