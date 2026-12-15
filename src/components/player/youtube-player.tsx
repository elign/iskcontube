"use client";

import * as React from "react";
import { AlertCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordLocalWatchItem } from "@/components/videos/continue-watching-strip";

interface YTPlayerInstance {
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  channelName: string;
  thumbnailUrl?: string;
  embeddable: boolean;
  startSeconds?: number;
}

function getYouTubeErrorMessage(errorCode: number): string {
  switch (errorCode) {
    case 100:
      return "This video is no longer available or has been marked private on YouTube.";
    case 101:
    case 150:
      return "The video owner has disabled embedded playback on external websites.";
    default:
      return "Unable to play this video in the embedded player.";
  }
}

let apiLoadPromise: Promise<void> | null = null;

function loadYouTubeIFrameApi(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<void>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      resolve();
    };

    if (
      !document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      )
    ) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

export function YouTubePlayer({
  videoId,
  title,
  channelName,
  thumbnailUrl,
  embeddable,
  startSeconds,
}: YouTubePlayerProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const playerRef = React.useRef<YTPlayerInstance | null>(null);
  const [playerError, setPlayerError] = React.useState<string | null>(
    embeddable
      ? null
      : "The video owner has disabled embedded playback on external websites."
  );

  React.useEffect(() => {
    recordLocalWatchItem({
      youtubeVideoId: videoId,
      title,
      channelName,
      thumbnailUrl,
    });
  }, [videoId, title, channelName, thumbnailUrl]);

  React.useEffect(() => {
    if (!embeddable) return;

    let cancelled = false;

    loadYouTubeIFrameApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      // Clear any previous node inside mount container before creating player
      containerRef.current.innerHTML = "";
      const mountEl = document.createElement("div");
      mountEl.className = "h-full w-full";
      containerRef.current.appendChild(mountEl);

      playerRef.current = new window.YT.Player(mountEl, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          rel: 0,
          controls: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          ...(startSeconds && startSeconds > 0 ? { start: startSeconds } : {}),
        },
        events: {
          onError: (event) => {
            if (!cancelled) {
              setPlayerError(getYouTubeErrorMessage(event.data));
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
    };
  }, [videoId, embeddable, startSeconds]);

  if (playerError) {
    return (
      <div className="flex aspect-video min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-xl border bg-muted/40 p-6 text-center">
        <AlertCircle className="h-9 w-9 text-muted-foreground" />
        <div className="max-w-md space-y-1">
          <p className="font-medium text-foreground">Playback Unavailable</p>
          <p className="text-sm text-muted-foreground">{playerError}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          Watch on YouTube
          <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label={`YouTube video player: ${title}`}
      className="aspect-video min-h-[220px] min-w-[200px] w-full overflow-hidden rounded-xl border bg-black"
    />
  );
}
