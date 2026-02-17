import { defineConfig } from "drizzle-kit";

export default defineConfig({
    schema: "./src/lib/db/master/schema.ts",
    out: "./src/lib/db/master/migrations",
    dialect: "postgresql",
    dbCredentials: {
        url: process.env.MASTER_DATABASE_URL!,
    },
});
