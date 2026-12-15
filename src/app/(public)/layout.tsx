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
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-10">
        {children}
      </main>
      <footer className="border-t-2 border-primary bg-card py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center justify-between gap-2 px-6 sm:flex-row">
          <p className="font-mono uppercase tracking-[0.06em]">
            IskconTube &mdash; Curated Spiritual Video Library
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/series"
              className="font-mono uppercase tracking-[0.06em] hover:text-foreground transition-colors"
            >
              Series
            </Link>
            <a
              href="/feed.xml"
              className="font-mono uppercase tracking-[0.06em] hover:text-foreground transition-colors"
            >
              RSS
            </a>
            <Link
              href="/admin/login"
              className="font-mono uppercase tracking-[0.06em] hover:text-foreground transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
