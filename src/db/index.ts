import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// One db module for the whole app: postgres-js talks to Supabase Postgres.
// DATABASE_URL is the transaction pooler (port 6543) the app uses; there is
// no local fallback, so a missing URL must fail loudly at startup.
function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add the Supabase transaction pooler URL to .env " +
        "(see .env.example). The app no longer falls back to a local SQLite file."
    );
  }
  const isLocal = /(^|@|\/\/)(localhost|127\.0\.0\.1|::1)([:/]|$)/.test(url);
  return postgres(url, {
    // required by Supabase's transaction pooler (PgBouncer)
    prepare: false,
    // Supabase needs TLS; localhost (e.g. a local Postgres) does not
    ssl: isLocal ? "prefer" : "require",
    // serverless-friendly small pool
    max: 5,
    // Supabase's transaction pooler hangs when queries are pipelined on one
    // connection (e.g. Promise.all of several selects), so send one at a time.
    max_pipeline: 1,
  });
}

// Cache on globalThis so Next.js dev hot reload reuses one client instead of
// leaking a new pool per reload.
const globalForDb = globalThis as unknown as {
  postgresClient?: ReturnType<typeof createClient>;
};

const client = globalForDb.postgresClient ?? createClient();
globalForDb.postgresClient = client;

export const db = drizzle(client, { schema });
export { schema };
