import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CursorPagination } from "@/components/videos/cursor-pagination";
import { ShortsShelf } from "@/components/videos/shorts-shelf";
import { VideoGrid } from "@/components/videos/video-grid";
import { cn } from "@/lib/utils";
import { getPublicChannelDetail } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface ChannelDetailPageProps {
  params: Promise<{ channelId: string }>;
  searchParams: Promise<{ cursor?: string; tab?: string }>;
}

export default async function ChannelDetailPage({
  params,
  searchParams,
}: ChannelDetailPageProps) {
  const { channelId } = await params;
  const { cursor, tab: rawTab } = await searchParams;
  const tab = rawTab === "shorts" ? "shorts" : "videos";

  const detail = await getPublicChannelDetail(channelId, cursor, tab);
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="riso-card flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
        {detail.channel.thumbnailUrl ? (
          <Image
            src={detail.channel.thumbnailUrl}
            alt={detail.channel.name}
            width={80}
            height={80}
            className="h-20 w-20 rounded-full object-cover border-2 border-primary shrink-0"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-secondary border-2 border-primary">
            <Tv className="h-8 w-8 text-primary" />
          </div>
        )}

        <div className="space-y-2 min-w-0">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
            {detail.channel.name}
          </h1>
          <p className="text-sm text-muted-foreground whitespace-pre-line line-clamp-4">
            {detail.channel.description || "No channel description."}
          </p>
          {detail.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {detail.categories.map((cat) => (
                <Link key={cat.id} href={`/categories/${cat.slug}`}>
                  <Badge variant="secondary" className="hover:bg-accent">
                    {cat.name}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* YouTube-style Channel Tabs: Videos vs Shorts */}
      <div className="flex gap-2 border-b-2 border-primary pb-2">
        <Link
          href={`/channels/${channelId}`}
          className={cn(
            "rounded-[2px] border-2 px-4 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] transition-colors",
            tab === "videos"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          Videos
        </Link>
        <Link
          href={`/channels/${channelId}?tab=shorts`}
          className={cn(
            "rounded-[2px] border-2 px-4 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] transition-colors",
            tab === "shorts"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"
          )}
        >
          Shorts (&lt;2m)
        </Link>
      </div>

      {tab === "shorts" ? (
        detail.videos.length === 0 ? (
          <div className="riso-card py-12 text-center text-sm text-muted-foreground">
            No Shorts (&lt; 2 minutes) available from this channel yet.
          </div>
        ) : (
          <ShortsShelf shorts={detail.videos} />
        )
      ) : (
        <VideoGrid
          videos={detail.videos}
          channelThumbnails={
            detail.channel.thumbnailUrl
              ? { [detail.channel.youtubeChannelId]: detail.channel.thumbnailUrl }
              : undefined
          }
          emptyMessage="No long-form videos available from this channel yet."
        />
      )}

      <CursorPagination
        basePath={`/channels/${channelId}`}
        currentCursor={cursor}
        nextCursor={detail.nextCursor}
        extraParams={tab === "shorts" ? { tab: "shorts" } : undefined}
      />
    </div>
  );
}
