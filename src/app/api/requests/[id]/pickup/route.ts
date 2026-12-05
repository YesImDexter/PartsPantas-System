import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

type Params = { params: Promise<{ id: string }> };

// Mark an ordered request as picked up (status "closed"), or undo it.
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) {
    return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
  }
  const { pickedUp = true } = (await request.json().catch(() => ({}))) as {
    pickedUp?: boolean;
  };

  const [req] = await db.select().from(schema.requests).where(eq(schema.requests.id, requestId));
  if (!req) return NextResponse.json({ error: "Request not found" }, { status: 404 });

  const from = pickedUp ? "ordered" : "closed";
  if (req.status !== from) {
    return NextResponse.json(
      {
        error: pickedUp
          ? "Only ordered requests can be marked as picked up"
          : "This request isn't marked as picked up",
      },
      { status: 400 }
    );
  }

  await db
    .update(schema.requests)
    .set({ status: pickedUp ? "closed" : "ordered" })
    .where(eq(schema.requests.id, requestId));
  return NextResponse.json({ ok: true, status: pickedUp ? "closed" : "ordered" });
}
