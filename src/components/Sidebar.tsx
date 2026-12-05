"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CarIcon,
  CategoryIcon,
  DatabaseIcon,
  MessageIcon,
  DashboardIcon,
  Logo,
  LogoutIcon,
  ModelIcon,
  PartIcon,
  PlusIcon,
  ShopIcon,
  TelegramIcon,
} from "@/components/Icons";

type NavLink = { href: string; label: string; Icon: (p: { className?: string }) => React.ReactNode };

const sections: { label: string; links: NavLink[] }[] = [
  {
    label: "Requests",
    links: [
      { href: "/", label: "Dashboard", Icon: DashboardIcon },
      { href: "/?new=1", label: "New request", Icon: PlusIcon },
    ],
  },
  {
    label: "Data",
    links: [
      { href: "/shops", label: "Shops", Icon: ShopIcon },
      { href: "/manufacturers", label: "Manufacturers", Icon: CarIcon },
      { href: "/models", label: "Models", Icon: ModelIcon },
      { href: "/parts", label: "Parts", Icon: PartIcon },
      { href: "/categories", label: "Categories", Icon: CategoryIcon },
    ],
  },
];

const settingsLinks: NavLink[] = [
  { href: "/database", label: "Database config", Icon: DatabaseIcon },
  { href: "/templates", label: "Message templates", Icon: MessageIcon },
  { href: "/telegram", label: "Telegram config", Icon: TelegramIcon },
];

function isActive(pathname: string, href: string) {
  if (href.startsWith("/?")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function NavItem({
  link,
  pathname,
  onNavigate,
}: {
  link: NavLink;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = isActive(pathname, link.href);
  const { Icon } = link;
  return (
    <Link
      href={link.href}
      onClick={onNavigate}
      className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-blue-50 text-blue-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
      {link.label}
    </Link>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex justify-center px-4 py-5">
        <Link href="/" aria-label="PartsPantas home" onClick={onNavigate}>
          <Logo />
        </Link>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.links.map((link) => (
                <li key={link.href}>
                  <NavItem link={link} pathname={pathname} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-slate-200 p-3">
        <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Config
        </p>
        {settingsLinks.map((link) => (
          <NavItem key={link.href} link={link} pathname={pathname} onNavigate={onNavigate} />
        ))}
      </div>
      <div className="border-t border-slate-200 p-3">
        <button
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
        >
          <LogoutIcon className="h-5 w-5 shrink-0 text-slate-400" />
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <SidebarContent />
    </aside>
  );
}
