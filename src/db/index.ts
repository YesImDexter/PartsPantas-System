import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

// One db module for the whole app: libsql talks to both a local SQLite file
// and Turso (hosted SQLite), so the same driver is used in dev and prod.
// DATABASE_URL set -> Turso; unset -> local file at data/app.db.
function createDb() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
    return drizzle(client, { schema });
  }
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  const client = createClient({ url: `file:${path.join(dataDir, "app.db")}` });
  return drizzle(client, { schema });
}

export const db = createDb();
export { schema };
