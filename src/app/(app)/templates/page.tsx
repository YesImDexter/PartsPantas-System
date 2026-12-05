import { db, schema } from "@/db";
import { TEMPLATE_DEFS } from "@/lib/templates";
import TemplatesClient from "./TemplatesClient";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const rows = await db.select().from(schema.messageTemplates);
  const saved = new Map(rows.map((r) => [r.key, r.body]));

  return (
    <TemplatesClient
      initial={TEMPLATE_DEFS.map((d) => ({
        key: d.key,
        body: saved.get(d.key) ?? d.body,
        custom: saved.has(d.key),
      }))}
    />
  );
}
