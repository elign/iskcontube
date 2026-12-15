import Link from "next/link";
import { PublicNavbar } from "@/components/navigation/public-navbar";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>IskconTube — Curated, distraction-free video library.</p>
          <Link
            href="/admin/login"
            className="hover:text-foreground transition-colors"
          >
            Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
