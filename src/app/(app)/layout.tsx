"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Logo, MenuIcon } from "@/components/Icons";
import Sidebar, { SidebarContent } from "@/components/Sidebar";

// Desktop: sidebar beside the content (unchanged). Below md: a top bar with
// a menu button that opens the sidebar as a drawer.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // close the drawer on navigation and lock body scroll while it is open
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-dvh bg-slate-50">
      {/* desktop sidebar, hidden on phones */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-xl">
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <MenuIcon className="h-6 w-6" />
          </button>
          <span className="flex-1">
            <Logo />
          </span>
        </header>
        {children}
      </div>
    </div>
  );
}
