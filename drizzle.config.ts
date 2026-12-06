import { defineConfig } from "drizzle-kit";
import { loadEnvConfig } from "@next/env";

// Read .env like the app does, so migrate targets the same database.
loadEnvConfig(process.cwd());

// Drizzle Kit config for Supabase Postgres. drizzle-kit needs a session
// (non-pooled) connection, so it uses DIRECT_URL; the app itself uses the
// transaction pooler via DATABASE_URL.
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL!,
  },
});
