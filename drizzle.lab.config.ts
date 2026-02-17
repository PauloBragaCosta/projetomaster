import { defineConfig } from "drizzle-kit";

export default defineConfig({
    schema: "./src/lib/db/lab/schema.ts",
    out: "./src/lib/db/lab/migrations",
    dialect: "postgresql",
    // No dbCredentials needed for 'generate' command
});
