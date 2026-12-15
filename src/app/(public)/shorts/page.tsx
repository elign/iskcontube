import { ShortsFeed } from "@/components/player/shorts-feed";
import { getPublicVideoById } from "@/repositories/videos/video-repository";
import { getPublicShorts } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface ShortsPageProps {
  searchParams: Promise<{ v?: string }>;
}

export default async function ShortsPage({ searchParams }: ShortsPageProps) {
  const { v } = await searchParams;
  const [{ videos, nextCursor }, targetVideo] = await Promise.all([
    getPublicShorts(undefined, 12),
    v ? getPublicVideoById(v) : Promise.resolve(null),
  ]);

  let orderedVideos = videos;
  if (targetVideo && targetVideo.isShort) {
    orderedVideos = [
      targetVideo,
      ...videos.filter((item) => item.youtubeVideoId !== targetVideo.youtubeVideoId),
    ];
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight">
            Shorts
          </h1>
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
            Approved devotional clips under 2 minutes &middot; Scroll or use
            &uarr;/&darr; keys
          </p>
        </div>
      </div>

      <ShortsFeed initialVideos={orderedVideos} initialCursor={nextCursor} />
    </div>
  );
}
