import RequestDetailClient from "./RequestDetailClient";
import { db, schema } from "@/db";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { shopImages } from "@/lib/shopImages";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function RequestPage({ params }: Params) {
  const { id } = await params;
  const requestId = Number(id);
  if (!Number.isInteger(requestId)) notFound();

  const [request] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, requestId));
  if (!request) notFound();

  const [requestShops, quotes, messages, shops] = await Promise.all([
    db
      .select()
      .from(schema.requestShops)
      .where(eq(schema.requestShops.requestId, requestId)),
    db
      .select()
      .from(schema.quotes)
      .where(eq(schema.quotes.requestId, requestId))
      .orderBy(asc(schema.quotes.priceSen)),
    db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.requestId, requestId))
      .orderBy(asc(schema.messages.id)),
    db.select().from(schema.shops),
  ]);

  return (
    <RequestDetailClient
      initialRequest={{
        id: request.id,
        makeName: request.makeName,
        modelName: request.modelName,
        year: request.year,
        partName: request.partText ?? (await partNameById(request.partId)),
        note: request.note,
        status: request.status,
        pickupDate: request.pickupDate,
        pickupTime: request.pickupTime,
        createdAt: request.createdAt?.toISOString() ?? null,
      }}
      initialRequestShops={requestShops.map((rs) => ({
        shopId: rs.shopId,
        status: rs.status,
        createdAt: rs.createdAt?.toISOString() ?? null,
      }))}
      initialQuotes={quotes.map((q) => ({
        id: q.id,
        shopId: q.shopId,
        priceSen: q.priceSen,
        rawText: q.rawText,
        isChosen: q.isChosen,
        createdAt: q.createdAt?.toISOString() ?? null,
      }))}
      initialMessages={messages.map((m) => ({
        id: m.id,
        shopId: m.shopId,
        direction: m.direction,
        text: m.text,
        createdAt: m.createdAt?.toISOString() ?? null,
      }))}
      shops={(() => {
        const images = shopImages(shops.map((s) => s.name));
        return shops.map((s) => ({ id: s.id, name: s.name, image: images[s.name] ?? null }));
      })()}
    />
  );
}

async function partNameById(partId: number | null): Promise<string> {
  if (partId === null) return "part";
  const [part] = await db
    .select()
    .from(schema.parts)
    .where(eq(schema.parts.id, partId));
  return part?.name ?? "part";
}
