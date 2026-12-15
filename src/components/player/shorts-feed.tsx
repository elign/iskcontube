"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, Loader2, Play, Repeat, SkipForward, Tv } from "lucide-react";
import { ShareVideoButton } from "@/components/player/share-video-button";
import { YouTubePlayer } from "@/components/player/youtube-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils/duration";
import type { Video } from "@/types/video";

interface ShortsFeedProps {
  initialVideos: Video[];
  initialCursor: string | null;
}

export function ShortsFeed({ initialVideos, initialCursor }: ShortsFeedProps) {
  const [videos, setVideos] = React.useState<Video[]>(initialVideos);
  const [nextCursor, setNextCursor] = React.useState<string | null>(
    initialCursor
  );
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [endBehavior, setEndBehavior] = React.useState<
    "loop" | "auto-next" | "stop"
  >("auto-next");

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const slideRefs = React.useRef<Array<HTMLDivElement | null>>([]);

  const loadMore = React.useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/shorts?cursor=${encodeURIComponent(nextCursor)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        videos: Video[];
        nextCursor: string | null;
      };
      setVideos((prev) => {
        const existingIds = new Set(prev.map((v) => v.youtubeVideoId));
        const fresh = data.videos.filter(
          (v) => !existingIds.has(v.youtubeVideoId)
        );
        return [...prev, ...fresh];
      });
      setNextCursor(data.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore]);

  // Track which Short is centered in the scroll viewport & prefetch near end
  React.useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-index"));
            if (Number.isFinite(idx)) {
              setActiveIndex(idx);
              if (nextCursor && idx >= videos.length - 3) {
                void loadMore();
              }
            }
          }
        }
      },
      { root, threshold: 0.6 }
    );

    for (const el of slideRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [videos.length, nextCursor, loadMore]);

  const scrollToIndex = React.useCallback(
    (index: number) => {
      const bounded = Math.max(0, Math.min(index, videos.length - 1));
      slideRefs.current[bounded]?.scrollIntoView({ behavior: "smooth" });
    },
    [videos.length]
  );

  // Keyboard navigation (Up/Down or j/k)
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, scrollToIndex]);

  if (videos.length === 0) {
    return (
      <div className="riso-card py-16 text-center text-sm text-muted-foreground">
        No short videos (&lt; 2 minutes) found in approved channels yet.
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex max-w-[520px] items-center justify-center gap-4">
      <div
        ref={containerRef}
        className="h-[calc(100dvh-11rem)] w-full max-w-[400px] snap-y snap-mandatory overflow-y-auto scroll-smooth pr-1"
      >
        {videos.map((video, idx) => {
          const isActive = idx === activeIndex;
          const durationLabel = formatDuration(video.durationSeconds);

          return (
            <div
              key={video.youtubeVideoId}
              data-index={idx}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className="flex h-[calc(100dvh-11rem)] snap-start snap-always flex-col justify-center py-2"
            >
              <div className="riso-card flex h-full flex-col overflow-hidden p-3 space-y-3">
                <div className="relative flex-1 min-h-[240px] w-full overflow-hidden rounded-[2px] border-2 border-primary bg-black">
                  {isActive ? (
                    <div className="h-full w-full [&>div]:h-full [&>div]:aspect-auto">
                      <YouTubePlayer
                        videoId={video.youtubeVideoId}
                        title={video.title}
                        channelName={video.channelName}
                        thumbnailUrl={video.thumbnailUrl}
                        embeddable={video.embeddable}
                        autoplay
                        loop={endBehavior === "loop"}
                        onEnded={
                          endBehavior === "auto-next" &&
                          idx < videos.length - 1
                            ? () => scrollToIndex(idx + 1)
                            : undefined
                        }
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToIndex(idx)}
                      className="relative flex h-full w-full items-center justify-center bg-black text-white"
                      aria-label={`Play ${video.title}`}
                    >
                      {video.thumbnailUrl && (
                        <Image
                          src={video.thumbnailUrl}
                          alt={video.title}
                          fill
                          className="object-cover opacity-80"
                        />
                      )}
                      <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-ui-md">
                        <Play className="h-5 w-5" />
                      </span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/watch/${video.youtubeVideoId}`}
                      className="line-clamp-2 font-heading text-base font-bold leading-snug hover:text-primary"
                    >
                      {video.title}
                    </Link>
                    {durationLabel && (
                      <Badge
                        variant="secondary"
                        className="shrink-0 font-mono text-[10px]"
                      >
                        {durationLabel}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/channels/${video.channelId}`}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-muted-foreground hover:text-foreground truncate"
                    >
                      <Tv className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{video.channelName}</span>
                    </Link>

                    <ShareVideoButton videoId={video.youtubeVideoId} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {loadingMore && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}
      </div>

      <div className="hidden flex-col gap-2 sm:flex">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous Short"
          disabled={activeIndex <= 0}
          onClick={() => scrollToIndex(activeIndex - 1)}
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
        <span className="text-center font-mono text-[11px] text-muted-foreground">
          {activeIndex + 1}/{videos.length}
        </span>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next Short"
          disabled={activeIndex >= videos.length - 1}
          onClick={() => scrollToIndex(activeIndex + 1)}
        >
          <ArrowDown className="h-4 w-4" />
        </Button>
        <Button
          variant={endBehavior !== "stop" ? "default" : "outline"}
          size="icon"
          title={
            endBehavior === "auto-next"
              ? "Auto-Next On (click to Loop)"
              : endBehavior === "loop"
                ? "Loop On (click to Stop at end)"
                : "Stop at end (click for Auto-Next)"
          }
          aria-label="Toggle Shorts playback mode"
          onClick={() =>
            setEndBehavior((prev) =>
              prev === "auto-next"
                ? "loop"
                : prev === "loop"
                  ? "stop"
                  : "auto-next"
            )
          }
        >
          {endBehavior === "loop" ? (
            <Repeat className="h-4 w-4" />
          ) : (
            <SkipForward className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
