import { AdminSidebar } from "@/components/navigation/admin-sidebar";
import { requireAdmin } from "@/lib/auth/admin-guard";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminSidebar email={session.email} />
      <main className="flex-1 p-6 lg:p-8">{children}</main>
    </div>
  );
}
