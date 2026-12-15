import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { VideoGrid } from "@/components/videos/video-grid";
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

      <VideoGrid
        videos={orderedVideos}
        emptyMessage="No available videos in this series yet."
      />
    </div>
  );
}
