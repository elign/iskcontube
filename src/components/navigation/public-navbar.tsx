"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Latest", href: "/latest" },
  { label: "Categories", href: "/categories" },
  { label: "Channels", href: "/channels" },
  { label: "Search", href: "/search" },
] as const;

export function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b-2 border-primary bg-background">
      <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-heading font-extrabold tracking-tight text-foreground group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[2px] border-2 border-primary bg-secondary text-primary shadow-[2px_2px_0_rgba(255,72,160,0.85)] transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5">
              <Sun className="h-4 w-4" />
            </span>
            <span className="font-heading text-xl font-extrabold tracking-tight">
              IskconTube
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "border-b-2 px-2.5 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] transition-colors",
                    isActive
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden w-56 sm:block lg:w-72"
            role="search"
          >
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search approved videos..."
              aria-label="Search approved videos"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-8"
            />
          </form>

          <ThemeToggle />

          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 font-heading">
                  <Sun className="h-4 w-4 text-primary" />
                  IskconTube
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-4 px-2">
                <form onSubmit={handleSearchSubmit} role="search">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search approved videos..."
                      aria-label="Search approved videos"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="h-9 pl-8"
                    />
                  </div>
                </form>

                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-col gap-1"
                >
                  {NAV_ITEMS.map((item) => {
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
                              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                              isActive
                                ? "bg-muted text-foreground"
                                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            )}
                          />
                        }
                      >
                        {item.label}
                      </SheetClose>
                    );
                  })}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
