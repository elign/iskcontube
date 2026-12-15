import { Button } from "@/components/ui/button";
import { CursorPagination } from "@/components/videos/cursor-pagination";
import { VideoGrid } from "@/components/videos/video-grid";
import { getPublicChannelThumbnails, getPublicLatestVideos } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface LatestPageProps {
  searchParams: Promise<{
    channel?: string;
    category?: string;
    sort?: string;
    cursor?: string;
  }>;
}

export default async function LatestPage({ searchParams }: LatestPageProps) {
  const params = await searchParams;
  const sort = params.sort === "oldest" ? "oldest" : "newest";

  const [{ videos, nextCursor, channels, categories }, channelThumbnails] =
    await Promise.all([
      getPublicLatestVideos({
        channelId: params.channel || undefined,
        categoryId: params.category || undefined,
        sort,
        cursor: params.cursor || undefined,
        limit: 24,
      }),
      getPublicChannelThumbnails(),
    ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Latest Videos
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse videos across all active approved channels.
          </p>
        </div>

        <form
          method="GET"
          action="/latest"
          className="flex flex-wrap items-center gap-2"
        >
          <select
            name="channel"
            aria-label="Filter by channel"
            defaultValue={params.channel ?? ""}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All Channels</option>
            {channels.map((ch) => (
              <option key={ch.youtubeChannelId} value={ch.youtubeChannelId}>
                {ch.name}
              </option>
            ))}
          </select>

          <select
            name="category"
            aria-label="Filter by category"
            defaultValue={params.category ?? ""}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            name="sort"
            aria-label="Sort order"
            defaultValue={sort}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <Button type="submit" size="sm" variant="secondary">
            Apply
          </Button>
        </form>
      </div>

      <VideoGrid
        videos={videos}
        channelThumbnails={channelThumbnails}
        emptyMessage="No videos match the selected filters."
      />

      <CursorPagination
        basePath="/latest"
        currentCursor={params.cursor}
        nextCursor={nextCursor}
        extraParams={{
          channel: params.channel,
          category: params.category,
          sort: sort !== "newest" ? sort : undefined,
        }}
      />
    </div>
  );
}
