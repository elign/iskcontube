import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CursorPagination } from "@/components/videos/cursor-pagination";
import { VideoGrid } from "@/components/videos/video-grid";
import { getPublicChannelDetail } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface ChannelDetailPageProps {
  params: Promise<{ channelId: string }>;
  searchParams: Promise<{ cursor?: string }>;
}

export default async function ChannelDetailPage({
  params,
  searchParams,
}: ChannelDetailPageProps) {
  const { channelId } = await params;
  const { cursor } = await searchParams;

  const detail = await getPublicChannelDetail(channelId, cursor);
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 sm:flex-row sm:items-start">
        {detail.channel.thumbnailUrl ? (
          <Image
            src={detail.channel.thumbnailUrl}
            alt={detail.channel.name}
            width={80}
            height={80}
            className="h-20 w-20 rounded-full object-cover border shrink-0"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-muted border">
            <Tv className="h-8 w-8 text-muted-foreground" />
          </div>
        )}

        <div className="space-y-2 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">
            {detail.channel.name}
          </h1>
          <p className="text-sm text-muted-foreground whitespace-pre-line line-clamp-4">
            {detail.channel.description || "No channel description."}
          </p>
          {detail.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {detail.categories.map((cat) => (
                <Link key={cat.id} href={`/categories/${cat.slug}`}>
                  <Badge variant="secondary" className="hover:bg-muted">
                    {cat.name}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <VideoGrid
        videos={detail.videos}
        emptyMessage="No available videos from this channel yet."
      />

      <CursorPagination
        basePath={`/channels/${channelId}`}
        currentCursor={cursor}
        nextCursor={detail.nextCursor}
      />
    </div>
  );
}
