import { VideoModerationManager } from "@/components/admin/video-moderation-manager";
import { getAdminCategories } from "@/services/category-service";
import { getAdminChannels } from "@/services/channel-service";
import { getAdminVideos } from "@/services/moderation-service";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage() {
  const [videosResult, channels, categories] = await Promise.all([
    getAdminVideos({ limit: 30 }),
    getAdminChannels(),
    getAdminCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Videos</h1>
        <p className="text-sm text-muted-foreground">
          Search, filter, hide, and restore indexed videos across approved
          channels.
        </p>
      </div>

      <VideoModerationManager
        initialVideos={videosResult.videos}
        initialCursor={videosResult.nextCursor}
        channels={channels}
        categories={categories}
      />
    </div>
  );
}
