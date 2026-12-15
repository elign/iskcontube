"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Maximize2, Minimize2, Repeat, SkipForward } from "lucide-react";
import { YouTubePlayer } from "@/components/player/youtube-player";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WatchExperienceProps {
  videoId: string;
  title: string;
  channelName: string;
  thumbnailUrl?: string;
  embeddable: boolean;
  startSeconds?: number;
  nextHref: string | null;
  infoAndDescription: React.ReactNode;
  sidebar: React.ReactNode;
}

export function WatchExperience({
  videoId,
  title,
  channelName,
  thumbnailUrl,
  embeddable,
  startSeconds,
  nextHref,
  infoAndDescription,
  sidebar,
}: WatchExperienceProps) {
  const router = useRouter();
  const [theater, setTheater] = React.useState(false);
  const [loop, setLoop] = React.useState(false);
  const [autoNext, setAutoNext] = React.useState(false);

  const handleEnded = React.useCallback(() => {
    if (autoNext && nextHref) {
      router.push(nextHref);
    }
  }, [autoNext, nextHref, router]);

  const playerBlock = (
    <div className="space-y-2">
      <YouTubePlayer
        videoId={videoId}
        title={title}
        channelName={channelName}
        thumbnailUrl={thumbnailUrl}
        embeddable={embeddable}
        startSeconds={startSeconds}
        loop={loop}
        onEnded={handleEnded}
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant={loop ? "default" : "outline"}
          size="xs"
          onClick={() => setLoop((prev) => !prev)}
          title="Loop this video (useful for kirtans and japa)"
        >
          <Repeat className="mr-1 h-3 w-3" />
          Loop {loop ? "On" : "Off"}
        </Button>

        {nextHref && (
          <Button
            type="button"
            variant={autoNext ? "default" : "outline"}
            size="xs"
            onClick={() => setAutoNext((prev) => !prev)}
            title="Automatically play next approved library video when finished"
          >
            <SkipForward className="mr-1 h-3 w-3" />
            Auto-Next {autoNext ? "On" : "Off"}
          </Button>
        )}

        <Button
          type="button"
          variant={theater ? "default" : "outline"}
          size="xs"
          className="hidden lg:inline-flex"
          onClick={() => setTheater((prev) => !prev)}
          title="Toggle Theater Mode"
        >
          {theater ? (
            <Minimize2 className="mr-1 h-3 w-3" />
          ) : (
            <Maximize2 className="mr-1 h-3 w-3" />
          )}
          Theater
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {theater && <div className="w-full">{playerBlock}</div>}

      <div
        className={cn(
          "grid gap-6 lg:items-start",
          "lg:grid-cols-[1fr_380px]"
        )}
      >
        <div className="min-w-0 space-y-4">
          {!theater && playerBlock}
          {infoAndDescription}
        </div>
        {sidebar}
      </div>
    </div>
  );
}
