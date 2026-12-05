import Link from "next/link";

export default function Nav({ title }: { title: string }) {
  return (
    <header className="mb-6">
      <nav className="mb-2 flex items-center gap-2 text-sm">
        <Link
          href="/"
          className="rounded-lg px-2.5 py-1.5 font-medium text-slate-500 hover:bg-slate-100"
        >
          Home
        </Link>
        <Link
          href="/shops"
          className="rounded-lg px-2.5 py-1.5 font-medium text-slate-500 hover:bg-slate-100"
        >
          Shops
        </Link>
        <Link
          href="/lists"
          className="rounded-lg px-2.5 py-1.5 font-medium text-slate-500 hover:bg-slate-100"
        >
          Lists
        </Link>
      </nav>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
    </header>
  );
}
