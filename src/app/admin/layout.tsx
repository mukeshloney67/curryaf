import type { Metadata } from "next";
import AdminSidebar from "./AdminSidebar";

export const metadata: Metadata = {
  title: { default: "Admin · CurryAF", template: "%s · CurryAF Admin" },
  description: "The CurryAF control room.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-wrap items-stretch bg-cream text-ink">
      <AdminSidebar />
      {children}
    </div>
  );
}
