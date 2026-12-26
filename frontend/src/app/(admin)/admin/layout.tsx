import { AdminShell } from "@/features/admin/components/AdminShell";
import { Suspense } from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen bg-[#F4F6F9]">
          <div className="hidden w-60 shrink-0 bg-[#0B3B59] lg:block" />
          <div className="flex-1 p-8" />
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
