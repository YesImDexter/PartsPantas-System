import Sidebar from "@/components/Sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-slate-50">
      <Sidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
