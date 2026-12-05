// One-time migration for the quote form feature: adds the quotes and
// request_shops columns and backfills form tokens for existing rows.
// For databases where `npm run db:migrate` (drizzle-kit push) cannot run
// non-interactively. Idempotent: skips columns that already exist.
import { createClient } from "@libsql/client";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const url =
  process.env.DATABASE_URL ||
  `file:${path.join(process.cwd(), "data", "app.db").split(path.sep).join("/")}`;

async function main() {
  const c = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });
  const cols = await c.execute("PRAGMA table_info(quotes)");
  const has = (name: string) => cols.rows.some((r) => r.name === name);
  if (!has("condition_note")) await c.execute("ALTER TABLE quotes ADD COLUMN condition_note text");
  if (!has("pickup_note")) await c.execute("ALTER TABLE quotes ADD COLUMN pickup_note text");
  const rsCols = await c.execute("PRAGMA table_info(request_shops)");
  const hasRs = (name: string) => rsCols.rows.some((r) => r.name === name);
  if (!hasRs("form_token")) await c.execute("ALTER TABLE request_shops ADD COLUMN form_token text");
  if (!hasRs("submitted_at")) await c.execute("ALTER TABLE request_shops ADD COLUMN submitted_at integer");
  const rows = await c.execute("SELECT id FROM request_shops WHERE form_token IS NULL");
  for (const r of rows.rows) {
    await c.execute({
      sql: "UPDATE request_shops SET form_token = ? WHERE id = ?",
      args: [randomBytes(24).toString("base64url"), Number(r.id)],
    });
  }
  console.log("migrated, tokens backfilled:", rows.rows.length);
}

main();
