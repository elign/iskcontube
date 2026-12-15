import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PlaySquare } from "lucide-react";
import { formatDuration } from "@/lib/utils/duration";
import { getVideosMapByIds } from "@/repositories/personal/personal-repository";
import { getPublishedSeriesBySlug } from "@/repositories/series/series-repository";
import type { Video } from "@/types/video";

export const dynamic = "force-dynamic";

interface SeriesDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function SeriesDetailPage({
  params,
}: SeriesDetailPageProps) {
  const { slug } = await params;
  const series = await getPublishedSeriesBySlug(slug);
  if (!series) {
    notFound();
  }

  const videosMap = await getVideosMapByIds(series.videoIds);
  const orderedVideos: Video[] = series.videoIds
    .map((id) => videosMap[id])
    .filter(
      (v): v is Video =>
        Boolean(v) &&
        v.channelActive === true &&
        v.moderationStatus === "visible" &&
        v.availabilityStatus === "available"
    );

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/series"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Series
        </Link>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          {series.title}
        </h1>
        {series.description && (
          <p className="max-w-[62ch] text-base text-muted-foreground">
            {series.description}
          </p>
        )}
      </div>

      {orderedVideos.length === 0 ? (
        <div className="riso-card py-12 text-center text-sm text-muted-foreground">
          No available videos in this series yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {orderedVideos.map((video, index) => {
            const durationLabel = formatDuration(video.durationSeconds);
            const episodeNum = String(index + 1).padStart(2, "0");

            return (
              <Link
                key={video.youtubeVideoId}
                href={`/watch/${video.youtubeVideoId}?series=${encodeURIComponent(series.slug)}`}
                className="group flex flex-col space-y-2.5"
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-[2px] border-2 border-primary bg-muted shadow-[3px_3px_0_rgba(255,72,160,0.85)] transition-all duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0_rgba(255,72,160,0.85)]">
                  {video.thumbnailUrl ? (
                    <Image
                      src={video.thumbnailUrl}
                      alt={video.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <PlaySquare className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 rounded-[2px] border border-primary bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary-foreground">
                    EP {episodeNum}
                  </span>
                  {durationLabel && (
                    <span className="absolute right-2 bottom-2 rounded-[2px] bg-primary px-1.5 py-0.5 font-mono text-[11px] text-primary-foreground tabular-nums">
                      {durationLabel}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="line-clamp-2 font-heading text-[15px] font-semibold leading-snug group-hover:text-primary transition-colors">
                    {video.title}
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                    {video.channelName}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
