import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import Nav from "@/components/Nav";
import CleanSeedButton from "./CleanSeedButton";

export const dynamic = "force-dynamic";

const tables = [
  { label: "Requests", table: schema.requests },
  { label: "Shops asked", table: schema.requestShops },
  { label: "Quotes", table: schema.quotes },
  { label: "Messages", table: schema.messages },
  { label: "Shops", table: schema.shops },
  { label: "Shop categories", table: schema.shopCategories },
  { label: "Manufacturers", table: schema.carMakes },
  { label: "Models", table: schema.carModels },
  { label: "Parts", table: schema.parts },
  { label: "Categories", table: schema.categories },
];

export default async function DatabasePage() {
  const url = process.env.DATABASE_URL;
  // Show only the host, never the auth token.
  const target = url
    ? { kind: "Turso", where: new URL(url).host }
    : { kind: "Local SQLite file", where: "data/app.db" };

  const counts = await Promise.all(
    tables.map(async (t) => {
      const [{ n }] = await db.select({ n: count() }).from(t.table);
      return { label: t.label, n };
    })
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <Nav title="Database config" subtitle="Which database the app uses and what's in it." />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Connection
          </h2>
          <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2.5 text-sm sm:flex-row sm:justify-between sm:gap-4">
            <span className="text-slate-500">Type</span>
            <span className="font-medium text-slate-900">{target.kind}</span>
          </div>
          <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2.5 text-sm sm:flex-row sm:justify-between sm:gap-4">
            <span className="text-slate-500">Location</span>
            <span className="break-all font-medium text-slate-900">{target.where}</span>
          </div>
          <div className="flex flex-col gap-0.5 py-2.5 text-sm sm:flex-row sm:justify-between sm:gap-4">
            <span className="text-slate-500">Auth token</span>
            <span className="font-medium text-slate-900">
              {url ? (process.env.DATABASE_AUTH_TOKEN ? "Set" : "Missing") : "Not needed"}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Set DATABASE_URL and DATABASE_AUTH_TOKEN in .env to use Turso; leave them empty for
            the local file.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Rows per table
          </h2>
          <div className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
            {counts.map((c) => (
              <div
                key={c.label}
                className="flex justify-between border-b border-slate-100 py-2 text-sm"
              >
                <span className="text-slate-500">{c.label}</span>
                <span className="font-medium tabular-nums text-slate-900">{c.n}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="md:col-span-2 rounded-xl border border-red-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-red-600">
            Danger zone
          </h2>
          <div className="flex items-center justify-between gap-6">
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-900">Clean seed</span> deletes every
              request, quote, message, shop, car, model, part and category, then adds the sample
              data again. Shops will need to join the Telegram bot again. Same as{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">npm run db:reset</code>.
            </p>
            <CleanSeedButton target={`${target.kind} (${target.where})`} />
          </div>
        </section>
      </div>
    </main>
  );
}
