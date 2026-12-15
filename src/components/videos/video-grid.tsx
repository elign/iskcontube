import { VideoCard } from "@/components/videos/video-card";
import type { Video } from "@/types/video";

interface VideoGridProps {
  videos: Video[];
  channelThumbnails?: Record<string, string>;
  emptyMessage?: string;
}

export function VideoGrid({
  videos,
  channelThumbnails,
  emptyMessage = "No videos available.",
}: VideoGridProps) {
  if (videos.length === 0) {
    return (
      <div className="riso-card py-12 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {videos.map((video) => (
        <VideoCard
          key={video.youtubeVideoId}
          video={video}
          channelThumbnailUrl={channelThumbnails?.[video.channelId]}
        />
      ))}
    </div>
  );
}
