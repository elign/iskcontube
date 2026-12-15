import Image from "next/image";
import Link from "next/link";
import { PlaySquare, Tv } from "lucide-react";
import { formatDuration } from "@/lib/utils/duration";
import type { Video } from "@/types/video";

interface VideoCardProps {
  video: Video;
  channelThumbnailUrl?: string;
}

export function VideoCard({ video, channelThumbnailUrl }: VideoCardProps) {
  const durationLabel = formatDuration(video.durationSeconds);

  return (
    <article className="group flex flex-col space-y-3">
      <Link
        href={`/watch/${video.youtubeVideoId}`}
        className="relative aspect-video w-full overflow-hidden rounded-[2px] border-2 border-primary bg-muted shadow-[3px_3px_0_rgba(255,72,160,0.85)] transition-all duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0_rgba(255,72,160,0.85)]"
      >
        {video.thumbnailUrl ? (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <PlaySquare className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        {durationLabel && (
          <span className="absolute right-2 bottom-2 rounded-[2px] border border-primary/50 bg-primary px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary-foreground tabular-nums">
            {durationLabel}
          </span>
        )}
      </Link>

      <div className="flex items-start gap-3">
        <Link
          href={`/channels/${video.channelId}`}
          className="mt-0.5 shrink-0"
          aria-label={video.channelName}
        >
          {channelThumbnailUrl ? (
            <Image
              src={channelThumbnailUrl}
              alt={video.channelName}
              width={36}
              height={36}
              className="h-9 w-9 rounded-full border-2 border-primary object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-primary bg-secondary text-secondary-foreground">
              <Tv className="h-4 w-4" />
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1 space-y-1">
          <Link
            href={`/watch/${video.youtubeVideoId}`}
            className="line-clamp-2 font-heading text-[15px] font-semibold leading-snug text-foreground hover:text-primary transition-colors"
          >
            {video.title}
          </Link>

          <div className="flex flex-col text-xs text-muted-foreground">
            <Link
              href={`/channels/${video.channelId}`}
              className="truncate font-medium hover:text-foreground transition-colors"
            >
              {video.channelName}
            </Link>
            <time
              dateTime={video.publishedAt}
              className="font-mono text-[11px] uppercase tracking-[0.04em]"
            >
              {new Date(video.publishedAt).toLocaleDateString()}
            </time>
          </div>
        </div>
      </div>
    </article>
  );
}
