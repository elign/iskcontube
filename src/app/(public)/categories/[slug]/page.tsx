import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CursorPagination } from "@/components/videos/cursor-pagination";
import { VideoGrid } from "@/components/videos/video-grid";
import { getPublicCategoryDetail, getPublicChannelThumbnails } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface CategoryDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cursor?: string }>;
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: CategoryDetailPageProps) {
  const { slug } = await params;
  const { cursor } = await searchParams;

  const [detail, channelThumbnails] = await Promise.all([
    getPublicCategoryDetail(slug, cursor),
    getPublicChannelThumbnails(),
  ]);
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {detail.category.name}
        </h1>
        {detail.category.description && (
          <p className="text-sm text-muted-foreground">
            {detail.category.description}
          </p>
        )}

        {detail.channels.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="text-xs font-medium text-muted-foreground">
              Channels:
            </span>
            {detail.channels.map((ch) => (
              <Link
                key={ch.youtubeChannelId}
                href={`/channels/${ch.youtubeChannelId}`}
              >
                <Badge variant="outline" className="hover:bg-muted">
                  {ch.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </div>

      <VideoGrid
        videos={detail.videos}
        channelThumbnails={channelThumbnails}
        emptyMessage="No videos available in this category yet."
      />

      <CursorPagination
        basePath={`/categories/${slug}`}
        currentCursor={cursor}
        nextCursor={detail.nextCursor}
      />
    </div>
  );
}
