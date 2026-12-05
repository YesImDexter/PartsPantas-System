import { defineConfig } from "drizzle-kit";

// Drizzle Kit config: generates migrations from src/db/schema.ts.
// Locally this targets the SQLite file at data/app.db; on Turso the same
// migrations are applied against DATABASE_URL from .env (libsql driver).
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: process.env.DATABASE_URL
    ? {
        url: process.env.DATABASE_URL,
        authToken: process.env.DATABASE_AUTH_TOKEN,
      }
    : { url: "file:./data/app.db" },
});
