const { createClient } = require("@libsql/client");
const { randomBytes } = require("crypto");
const path = require("path");
(async () => {
  const dbPath = path.join(process.cwd(), "data", "app.db").split(path.sep).join("/");
  const c = createClient({ url: "file:" + dbPath });
  const cols = await c.execute("PRAGMA table_info(quotes)");
  const has = (name) => cols.rows.some((r) => r.name === name);
  if (!has("condition_note")) await c.execute("ALTER TABLE quotes ADD COLUMN condition_note text");
  if (!has("pickup_note")) await c.execute("ALTER TABLE quotes ADD COLUMN pickup_note text");
  const rsCols = await c.execute("PRAGMA table_info(request_shops)");
  const hasRs = (name) => rsCols.rows.some((r) => r.name === name);
  if (!hasRs("form_token")) await c.execute("ALTER TABLE request_shops ADD COLUMN form_token text");
  if (!hasRs("submitted_at")) await c.execute("ALTER TABLE request_shops ADD COLUMN submitted_at integer");
  const rows = await c.execute("SELECT id FROM request_shops WHERE form_token IS NULL");
  for (const r of rows.rows) {
    await c.execute({
      sql: "UPDATE request_shops SET form_token = ? WHERE id = ?",
      args: [randomBytes(24).toString("base64url"), r.id],
    });
  }
  console.log("migrated, tokens backfilled:", rows.rows.length);
})();
