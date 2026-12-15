import Image from "next/image";
import Link from "next/link";
import { PlaySquare } from "lucide-react";
import { formatDuration } from "@/lib/utils/duration";
import type { Video } from "@/types/video";

export function VideoCard({ video }: { video: Video }) {
  const durationLabel = formatDuration(video.durationSeconds);

  return (
    <article className="group flex flex-col space-y-2.5">
      <Link
        href={`/watch/${video.youtubeVideoId}`}
        className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted"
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
          <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
            {durationLabel}
          </span>
        )}
      </Link>

      <div className="space-y-1">
        <Link
          href={`/watch/${video.youtubeVideoId}`}
          className="line-clamp-2 text-sm font-medium leading-snug text-foreground hover:text-primary transition-colors"
        >
          {video.title}
        </Link>

        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <Link
            href={`/channels/${video.channelId}`}
            className="hover:text-foreground transition-colors truncate"
          >
            {video.channelName}
          </Link>
          <span>&middot;</span>
          <time dateTime={video.publishedAt}>
            {new Date(video.publishedAt).toLocaleDateString()}
          </time>
        </div>
      </div>
    </article>
  );
}
