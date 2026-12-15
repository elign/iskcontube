"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  Flame,
  FolderTree,
  Home,
  Layers,
  Lock,
  Menu,
  Rss,
  Search,
  Sun,
  Tv,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const SIDEBAR_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Shorts", href: "/shorts", icon: Flame },
  { label: "Latest", href: "/latest", icon: Clock },
  { label: "Series", href: "/series", icon: Layers },
  { label: "Categories", href: "/categories", icon: FolderTree },
  { label: "Channels", href: "/channels", icon: Tv },
] as const;

function HeaderSearchBox() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    function handleSlashShortcut(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    window.addEventListener("keydown", handleSlashShortcut);
    return () => window.removeEventListener("keydown", handleSlashShortcut);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = (inputRef.current?.value ?? "").trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  }

  return (
    <form
      onSubmit={handleSearchSubmit}
      role="search"
      className="flex flex-1 max-w-xl items-center"
    >
      <Input
        key={urlQuery}
        ref={inputRef}
        type="search"
        defaultValue={urlQuery}
        placeholder="Search approved videos... (press /)"
        aria-label="Search approved videos"
        className="h-9 rounded-r-none border-2 border-primary bg-card text-sm focus-visible:ring-0"
      />
      <Button
        type="submit"
        variant="secondary"
        aria-label="Search"
        className="h-9 rounded-l-none border-2 border-l-0 border-primary px-3.5"
      >
        <Search className="h-4 w-4" />
      </Button>
    </form>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  function handleMenuClick() {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen(true);
    } else {
      setExpanded((prev) => !prev);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* YouTube-style minimal top header: Logo + Centered Search + Theme */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b-2 border-primary bg-background px-3 sm:px-4">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleMenuClick}
            aria-label="Toggle navigation sidebar"
            className="h-9 w-9"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link
            href="/"
            className="flex items-center gap-2 font-heading font-extrabold tracking-tight text-foreground group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[2px] border-2 border-primary bg-secondary text-primary shadow-[2px_2px_0_rgba(255,72,160,0.85)] transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
              <Sun className="h-4 w-4" />
            </span>
            <span className="hidden font-heading text-lg font-extrabold tracking-tight sm:inline">
              IskconTube
            </span>
          </Link>
        </div>

        <React.Suspense
          fallback={
            <div className="h-9 flex-1 max-w-xl rounded-[2px] border-2 border-primary bg-card" />
          }
        >
          <HeaderSearchBox />
        </React.Suspense>

        <div className="flex items-center gap-1 shrink-0">
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Left Icon Sidebar (compact icon rail by default, expandable via hamburger) */}
        <aside
          aria-label="Primary navigation"
          className={cn(
            "hidden md:flex shrink-0 flex-col justify-between border-r-2 border-primary bg-background sticky top-14 h-[calc(100vh-3.5rem)] transition-all duration-200",
            expanded ? "w-56 p-3" : "w-[76px] py-3 px-1.5"
          )}
        >
          <nav className="flex flex-col gap-1.5">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={item.label}
                  className={cn(
                    "flex items-center rounded-[2px] border-2 transition-all duration-120",
                    expanded
                      ? "gap-3 px-3 py-2 text-xs font-mono uppercase tracking-[0.06em]"
                      : "flex-col justify-center gap-1 py-2.5 px-1 text-[10px] font-mono uppercase tracking-[0.04em]",
                    isActive
                      ? "border-primary bg-secondary text-secondary-foreground shadow-[2px_2px_0_rgba(255,72,160,0.85)]"
                      : "border-transparent text-muted-foreground hover:border-primary/40 hover:bg-card hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-1 border-t border-border pt-3">
            <a
              href="/feed.xml"
              title="RSS Feed"
              className={cn(
                "flex items-center rounded-[2px] text-muted-foreground hover:text-foreground transition-colors",
                expanded
                  ? "gap-3 px-3 py-2 font-mono text-xs uppercase tracking-[0.06em]"
                  : "flex-col justify-center gap-1 py-2 px-1 font-mono text-[10px] uppercase"
              )}
            >
              <Rss className="h-4 w-4 shrink-0" />
              <span>RSS</span>
            </a>
            <Link
              href="/admin/login"
              title="Admin"
              className={cn(
                "flex items-center rounded-[2px] text-muted-foreground hover:text-foreground transition-colors",
                expanded
                  ? "gap-3 px-3 py-2 font-mono text-xs uppercase tracking-[0.06em]"
                  : "flex-col justify-center gap-1 py-2 px-1 font-mono text-[10px] uppercase"
              )}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Admin</span>
            </Link>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Icon Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed right-0 bottom-0 left-0 z-40 flex h-14 items-center justify-around border-t-2 border-primary bg-background px-1 md:hidden"
      >
        {SIDEBAR_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-[2px] px-2 py-1 font-mono text-[10px] uppercase",
                isActive ? "text-primary font-semibold" : "text-muted-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Full Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 font-heading">
              <Sun className="h-4 w-4 text-primary" />
              IskconTube
            </SheetTitle>
          </SheetHeader>
          <nav
            aria-label="Mobile drawer navigation"
            className="mt-6 flex flex-col gap-1.5 px-2"
          >
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <SheetClose
                  key={item.href}
                  nativeButton={false}
                  render={
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-[2px] border-2 px-3 py-2 font-mono text-xs uppercase tracking-[0.06em]",
                        isActive
                          ? "border-primary bg-secondary text-secondary-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      )}
                    />
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </SheetClose>
              );
            })}
            <SheetClose
              nativeButton={false}
              render={
                <Link
                  href="/admin/login"
                  className="mt-4 flex items-center gap-3 border-t border-border px-3 pt-4 font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground"
                />
              }
            >
              <Lock className="h-4 w-4" />
              Admin
            </SheetClose>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
