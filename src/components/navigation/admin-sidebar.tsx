"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import {
  Bookmark,
  FolderTree,
  Layers,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Sun,
  Tv,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  getFirebaseAuth,
  isFirebaseClientConfigured,
} from "@/lib/firebase/client";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Channels", href: "/admin/channels", icon: Tv },
  { label: "Videos", href: "/admin/videos", icon: Video },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Series", href: "/admin/series", icon: Layers },
  { label: "Synchronization", href: "/admin/synchronization", icon: RefreshCw },
  { label: "Personal", href: "/admin/personal", icon: Bookmark },
  { label: "Settings", href: "/admin/settings", icon: Settings },
] as const;

export function AdminSidebar({ email }: { email: string | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      if (isFirebaseClientConfigured()) {
        await signOut(getFirebaseAuth()).catch(() => undefined);
      }
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <aside className="flex w-full flex-col border-b-2 border-primary bg-card md:w-64 md:border-r-2 md:border-b-0">
      <div className="flex h-14 items-center justify-between border-b-2 border-primary px-4">
        <Link
          href="/admin/dashboard"
          className="flex items-center gap-2 font-heading font-extrabold"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-[2px] border-2 border-primary bg-secondary text-primary shadow-[2px_2px_0_rgba(255,72,160,0.85)]">
            <Sun className="h-4 w-4" />
          </span>
          <span>IskconTube Admin</span>
        </Link>
        <ThemeToggle />
      </div>

      <nav
        aria-label="Admin navigation"
        className="flex flex-1 gap-1 overflow-x-auto p-3 md:flex-col"
      >
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-3 space-y-2">
        {email && (
          <p className="truncate px-2 text-xs text-muted-foreground">
            {email}
          </p>
        )}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 justify-start"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Public Site
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
