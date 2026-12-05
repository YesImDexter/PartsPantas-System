import QuoteFormClient from "./QuoteFormClient";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

// Public page for partner shops: the unguessable token is the only access
// control. It shows this shop's own request only, never other shops' data.
export default async function QuotePage({ params }: Params) {
  const { token } = await params;

  const [rs] = await db
    .select()
    .from(schema.requestShops)
    .where(eq(schema.requestShops.formToken, token));
  if (!rs) {
    return <InvalidMessage text="This form link is not valid. Please ask PartsPantas for a new link." />;
  }

  const [req] = await db
    .select()
    .from(schema.requests)
    .where(eq(schema.requests.id, rs.requestId));
  if (!req) {
    return <InvalidMessage text="This form link is not valid. Please ask PartsPantas for a new link." />;
  }

  let partName = req.partText ?? "part";
  if (!req.partText && req.partId !== null) {
    const [part] = await db
      .select()
      .from(schema.parts)
      .where(eq(schema.parts.id, req.partId));
    partName = part?.name ?? "part";
  }

  // remember that the shop opened the form, for the per-shop status display
  if (rs.status === "sent") {
    await db
      .update(schema.requestShops)
      .set({ status: "opened" })
      .where(eq(schema.requestShops.id, rs.id));
  }

  return (
    <QuoteFormClient
      token={token}
      requestStatus={req.status}
      makeName={req.makeName}
      modelName={req.modelName}
      year={req.year}
      partName={partName}
      note={req.note}
    />
  );
}

function InvalidMessage({ text }: { text: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">PartsPantas</h1>
        <p className="mt-3 text-sm text-slate-600">{text}</p>
      </div>
    </main>
  );
}
