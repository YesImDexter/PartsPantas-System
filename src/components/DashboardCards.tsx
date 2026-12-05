import { formatPrice } from "@/lib/price";

export type DashboardStats = {
  open: number;
  total: number;
  newThisWeek: number;
  perDay: { label: string; count: number }[]; // last 7 days, oldest first
  replies: { replied: number; waiting: number; noStock: number };
  pickups: { id: number; part: string; car: string; when: string }[];
  ordered: number;
  spentSen: number;
  savedSen: number;
  shopsConnected: number;
  shopsActive: number;
};

type Tone = "green" | "amber" | "slate" | "blue";

const PILL: Record<Tone, string> = {
  green: "bg-green-50 text-green-700",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-slate-100 text-slate-600",
  blue: "bg-blue-50 text-blue-700",
};
const DOT: Record<Tone, string> = {
  green: "bg-green-500",
  amber: "bg-amber-500",
  slate: "bg-slate-400",
  blue: "bg-blue-500",
};

function Card({
  label,
  value,
  pill,
  pillTone = "slate",
  caption,
  className = "",
  children,
}: {
  label: string;
  value: React.ReactNode;
  pill?: string;
  pillTone?: Tone;
  caption?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 md:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {pill && (
          <span
            className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${PILL[pillTone]}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${DOT[pillTone]}`} />
            {pill}
          </span>
        )}
      </div>
      <p className="mt-1 text-[2rem] font-bold leading-tight tracking-tight tabular-nums text-slate-900">
        {value}
      </p>
      {caption && <p className="text-xs text-slate-400">{caption}</p>}
      {children && <div className="mt-4 flex-1">{children}</div>}
    </section>
  );
}

export default function DashboardCards({ s }: { s: DashboardStats }) {
  const maxDay = Math.max(1, ...s.perDay.map((d) => d.count));
  const repliesTotal = s.replies.replied + s.replies.waiting + s.replies.noStock;
  const pct = (n: number, of: number) => (of === 0 ? 0 : Math.round((n / of) * 100));
  const spentPlusSaved = s.spentSen + s.savedSen;
  const connectedPct = pct(s.shopsConnected, s.shopsActive);

  return (
    <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-6 md:gap-4">
      <Card
        className="md:col-span-2"
        label="Open requests"
        value={s.open}
        caption={`${s.total} requests in total`}
        pill={`${s.newThisWeek} this week`}
        pillTone={s.newThisWeek > 0 ? "blue" : "slate"}
      >
        <div className="flex h-16 items-end gap-1.5">
          {s.perDay.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div
                title={`${d.count} on ${d.label}`}
                className={`w-full rounded-t-sm ${
                  i === s.perDay.length - 1 ? "bg-blue-500" : "bg-blue-200"
                }`}
                style={{ height: `${Math.max(4, (d.count / maxDay) * 48)}px` }}
              />
              <span className="text-[10px] text-slate-400">{d.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card
        className="md:col-span-2"
        label="Waiting for replies"
        value={s.replies.waiting}
        caption="shops yet to answer open requests"
        pill={s.replies.waiting === 0 ? "all answered" : "needs a nudge"}
        pillTone={s.replies.waiting === 0 ? "green" : "amber"}
      >
        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="bg-green-500" style={{ width: `${pct(s.replies.replied, repliesTotal)}%` }} />
          <div className="bg-amber-400" style={{ width: `${pct(s.replies.waiting, repliesTotal)}%` }} />
          <div className="bg-slate-300" style={{ width: `${pct(s.replies.noStock, repliesTotal)}%` }} />
        </div>
        <div className="mt-3 flex justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Replied {s.replies.replied}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Waiting {s.replies.waiting}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            No stock {s.replies.noStock}
          </span>
        </div>
      </Card>

      <Card
        className="md:col-span-2"
        label="Orders confirmed"
        value={s.ordered}
        caption={s.ordered === 0 ? "no orders yet" : `${formatPrice(s.spentSen)} spent`}
        pill={s.savedSen > 0 ? `saved ${formatPrice(s.savedSen)}` : undefined}
        pillTone="green"
      >
        {spentPlusSaved > 0 && (
          <>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="bg-blue-500" style={{ width: `${pct(s.spentSen, spentPlusSaved)}%` }} />
              <div className="bg-green-400" style={{ width: `${pct(s.savedSen, spentPlusSaved)}%` }} />
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Spent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-400" />
                Saved vs highest quote
              </span>
            </div>
          </>
        )}
      </Card>

      <Card
        className="md:col-span-3"
        label="Pending pickup"
        value={s.pickups.length}
        pill={s.pickups.length === 0 ? "all collected" : "to collect"}
        pillTone={s.pickups.length === 0 ? "green" : "amber"}
      >
        {s.pickups.length === 0 ? (
          <p className="text-xs text-slate-400">Nothing waiting to be collected.</p>
        ) : (
          <div className="text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-1.5 text-slate-400">
              <span>Part</span>
              <span>Pickup</span>
            </div>
            {s.pickups.slice(0, 3).map((p) => (
              <a
                key={p.id}
                href={`/requests/${p.id}`}
                className="flex justify-between gap-4 border-b border-slate-100 py-2 last:border-0 hover:text-blue-700"
              >
                <span className="truncate text-slate-700">
                  <span className="font-medium text-slate-900">{p.part}</span> · {p.car}
                </span>
                <span className="shrink-0 text-slate-600">{p.when || "not set"}</span>
              </a>
            ))}
          </div>
        )}
      </Card>

      <Card
        className="md:col-span-3"
        label="Shops connected"
        value={
          <>
            {s.shopsConnected}
            <span className="text-lg font-semibold text-slate-400"> / {s.shopsActive}</span>
          </>
        }
        caption="active shops on Telegram"
        pill={`${connectedPct}%`}
        pillTone={connectedPct === 100 ? "green" : "amber"}
      >
        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="rounded-full bg-blue-500" style={{ width: `${connectedPct}%` }} />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {s.shopsActive - s.shopsConnected === 0
            ? "Every active shop can receive requests."
            : `${s.shopsActive - s.shopsConnected} still need to open their join link.`}
        </p>
      </Card>
    </div>
  );
}
