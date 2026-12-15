import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Flame, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/utils/duration";
import type { Video } from "@/types/video";

export function ShortsShelf({ shorts }: { shorts: Video[] }) {
  if (shorts.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between border-b-2 border-primary pb-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[2px] border-2 border-primary bg-secondary text-primary">
            <Flame className="h-4 w-4" />
          </span>
          <h2 className="font-heading text-xl font-extrabold tracking-tight">
            Shorts
          </h2>
        </div>

        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/shorts" />}
        >
          View all
          <ArrowRight className="ml-1.5 h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {shorts.map((short) => {
          const durationLabel = formatDuration(short.durationSeconds);

          return (
            <Link
              key={short.youtubeVideoId}
              href={`/shorts?v=${encodeURIComponent(short.youtubeVideoId)}`}
              className="group flex flex-col space-y-2"
            >
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[2px] border-2 border-primary bg-muted shadow-[3px_3px_0_rgba(255,72,160,0.85)] transition-all duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0_rgba(255,72,160,0.85)]">
                {short.thumbnailUrl ? (
                  <Image
                    src={short.thumbnailUrl}
                    alt={short.title}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                    className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Play className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                {durationLabel && (
                  <span className="absolute right-1.5 bottom-1.5 rounded-[2px] border border-primary/50 bg-primary px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary-foreground tabular-nums">
                    {durationLabel}
                  </span>
                )}
              </div>

              <div className="space-y-0.5">
                <p className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                  {short.title}
                </p>
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.04em] text-muted-foreground">
                  {short.channelName}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
