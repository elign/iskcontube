import { Button } from "@/components/ui/button";
import { CursorPagination } from "@/components/videos/cursor-pagination";
import { VideoGrid } from "@/components/videos/video-grid";
import {
  getPublicChannelThumbnails,
  getPublicLatestVideos,
} from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface LatestPageProps {
  searchParams: Promise<{
    channel?: string;
    category?: string;
    sort?: string;
    format?: string;
    cursor?: string;
  }>;
}

export default async function LatestPage({ searchParams }: LatestPageProps) {
  const params = await searchParams;
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  const format =
    params.format === "shorts"
      ? "shorts"
      : params.format === "all"
        ? "all"
        : "normal";

  const [{ videos, nextCursor, channels, categories }, channelThumbnails] =
    await Promise.all([
      getPublicLatestVideos({
        channelId: params.channel || undefined,
        categoryId: params.category || undefined,
        sort,
        format,
        cursor: params.cursor || undefined,
        limit: 24,
      }),
      getPublicChannelThumbnails(),
    ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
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
            className="h-9 rounded-[2px] border-2 border-primary bg-card px-3 font-mono text-xs uppercase tracking-[0.04em]"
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
            className="h-9 rounded-[2px] border-2 border-primary bg-card px-3 font-mono text-xs uppercase tracking-[0.04em]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            name="format"
            aria-label="Filter by format"
            defaultValue={format}
            className="h-9 rounded-[2px] border-2 border-primary bg-card px-3 font-mono text-xs uppercase tracking-[0.04em]"
          >
            <option value="normal">Long Videos</option>
            <option value="shorts">Shorts (&lt;2m)</option>
            <option value="all">All Durations</option>
          </select>

          <select
            name="sort"
            aria-label="Sort order"
            defaultValue={sort}
            className="h-9 rounded-[2px] border-2 border-primary bg-card px-3 font-mono text-xs uppercase tracking-[0.04em]"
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
          format: format !== "normal" ? format : undefined,
          sort: sort !== "newest" ? sort : undefined,
        }}
      />
    </div>
  );
}
