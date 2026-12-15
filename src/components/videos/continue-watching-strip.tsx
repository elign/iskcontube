"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { PlaySquare, X } from "lucide-react";

export interface LocalWatchItem {
  youtubeVideoId: string;
  title: string;
  channelName: string;
  thumbnailUrl?: string;
  watchedAt: number;
}

const STORAGE_KEY = "iskcontube_continue_watching";
const STORAGE_EVENT = "iskcontube_continue_watching_change";
const MAX_LOCAL_ITEMS = 6;

export function recordLocalWatchItem(
  item: Omit<LocalWatchItem, "watchedAt">
): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const existing: LocalWatchItem[] = raw ? JSON.parse(raw) : [];
    const filtered = Array.isArray(existing)
      ? existing.filter((x) => x.youtubeVideoId !== item.youtubeVideoId)
      : [];
    const next: LocalWatchItem[] = [
      { ...item, watchedAt: Date.now() },
      ...filtered,
    ].slice(0, MAX_LOCAL_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore localStorage quota/privacy errors
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

export function ContinueWatchingStrip() {
  const raw = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const items: LocalWatchItem[] = React.useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
    } catch {
      return [];
    }
  }, [raw]);

  if (items.length === 0) return null;

  function handleClear() {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-xl font-extrabold tracking-tight">
          Recently Watched (This Device)
        </h2>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.youtubeVideoId}
            href={`/watch/${item.youtubeVideoId}`}
            className="riso-card riso-card-interactive flex items-center gap-3 p-2.5"
          >
            {item.thumbnailUrl ? (
              <Image
                src={item.thumbnailUrl}
                alt={item.title}
                width={80}
                height={45}
                className="h-12 w-20 shrink-0 rounded-[2px] border border-primary/50 object-cover"
              />
            ) : (
              <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-[2px] border border-primary/50 bg-muted">
                <PlaySquare className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 font-heading text-xs font-semibold leading-snug">
                {item.title}
              </p>
              <p className="truncate font-mono text-[10px] uppercase text-muted-foreground">
                {item.channelName}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
