import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/server/http";
import AdminSidebar from "./AdminSidebar";

export const metadata: Metadata = {
  title: { default: "Admin · CurryAF", template: "%s · CurryAF Admin" },
  description: "The CurryAF control room.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Admins only. Everyone else gets a plain 404, so the panel's address gives nothing away. */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const v = await getViewer();
  if (!v) redirect("/signup?mode=login&next=/admin");
  if (!v.isAdmin) notFound();
  return (
    <div className="flex min-h-screen flex-wrap items-stretch bg-cream text-ink">
      <AdminSidebar />
      {children}
    </div>
  );
}
