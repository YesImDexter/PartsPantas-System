"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  {
    label: "Requests",
    links: [
      { href: "/", label: "Dashboard" },
      { href: "/?new=1", label: "New request" },
    ],
  },
  {
    label: "Data",
    links: [
      { href: "/shops", label: "Shops" },
      { href: "/cars", label: "Cars" },
      { href: "/models", label: "Models" },
      { href: "/parts", label: "Parts" },
      { href: "/categories", label: "Categories" },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href.startsWith("/?")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="px-5 py-5">
        <Link href="/" className="text-xl font-bold text-slate-900">
          Parts<span className="text-blue-600">Pantas</span>
        </Link>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-blue-50 text-blue-700"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
