import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { renderTemplate, templateDef, type TemplateKey } from "@/lib/templates";

// Saved wording from the database, or the default when none is saved.
export async function getTemplateBody(key: TemplateKey): Promise<string> {
  try {
    const [row] = await db
      .select()
      .from(schema.messageTemplates)
      .where(eq(schema.messageTemplates.key, key));
    if (row) return row.body;
  } catch (e) {
    // table missing (migration not run yet): fall back to the default
    console.error("message template lookup failed:", e);
  }
  return templateDef(key).body;
}

export async function renderMessage(
  key: TemplateKey,
  vars: Record<string, string | null | undefined> = {}
): Promise<string> {
  return renderTemplate(await getTemplateBody(key), vars);
}
