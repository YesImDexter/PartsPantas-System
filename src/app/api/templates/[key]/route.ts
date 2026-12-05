import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { isTemplateKey, templateDef } from "@/lib/templates";

type Params = { params: Promise<{ key: string }> };

// Save new wording for one template.
export async function PUT(request: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!isTemplateKey(key)) {
    return NextResponse.json({ error: "Unknown template" }, { status: 404 });
  }
  const { body } = (await request.json().catch(() => ({}))) as { body?: string };
  const text = body?.trim();
  if (!text) {
    return NextResponse.json({ error: "Message can't be empty" }, { status: 400 });
  }
  if (text.length > 3500) {
    return NextResponse.json({ error: "Message is too long for Telegram" }, { status: 400 });
  }
  if ((text.match(/\[\[/g) ?? []).length !== (text.match(/\]\]/g) ?? []).length) {
    return NextResponse.json({ error: "Every [[ needs a matching ]]" }, { status: 400 });
  }

  await db
    .insert(schema.messageTemplates)
    .values({ key, body: text, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: schema.messageTemplates.key,
      set: { body: text, updatedAt: new Date() },
    });
  return NextResponse.json({ ok: true });
}

// Reset to the default wording.
export async function DELETE(_request: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!isTemplateKey(key)) {
    return NextResponse.json({ error: "Unknown template" }, { status: 404 });
  }
  await db.delete(schema.messageTemplates).where(eq(schema.messageTemplates.key, key));
  return NextResponse.json({ ok: true, body: templateDef(key).body });
}
