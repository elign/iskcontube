import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers, Play, Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContinueWatchingStrip } from "@/components/videos/continue-watching-strip";
import { ShortsShelf } from "@/components/videos/shorts-shelf";
import { VideoGrid } from "@/components/videos/video-grid";
import { formatDuration } from "@/lib/utils/duration";
import { getHomepageData } from "@/services/public-library-service";

export const revalidate = 60;

export default async function HomePage() {
  const {
    latestVideos,
    shorts,
    categories,
    channels,
    channelThumbnails,
    featuredVideo,
    series,
  } = await getHomepageData();

  const topVideos = latestVideos.slice(0, 8);
  const bottomVideos = latestVideos.slice(8, 20);

  return (
    <div className="space-y-8">
      {/* YouTube-style Category Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Link href="/">
          <Badge className="shrink-0 cursor-pointer rounded-[2px] border-2 border-primary bg-primary px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-primary-foreground">
            All
          </Badge>
        </Link>
        {categories.map((cat) => (
          <Link key={cat.id} href={`/categories/${cat.slug}`}>
            <Badge
              variant="secondary"
              className="shrink-0 cursor-pointer rounded-[2px] border-2 border-primary/50 bg-card px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-foreground transition-colors hover:border-primary hover:bg-secondary"
            >
              {cat.name}
            </Badge>
          </Link>
        ))}
      </div>

      {/* Optional Pinned Featured Video */}
      {featuredVideo && (
        <section className="space-y-2.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-primary">
            Featured Selection
          </div>
          <Link
            href={`/watch/${featuredVideo.youtubeVideoId}`}
            className="riso-card riso-card-interactive riso-grain grid gap-5 p-4 sm:grid-cols-[300px_1fr] sm:items-center"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-[2px] border-2 border-primary bg-muted">
              {featuredVideo.thumbnailUrl && (
                <Image
                  src={featuredVideo.thumbnailUrl}
                  alt={featuredVideo.title}
                  fill
                  className="object-cover"
                />
              )}
              <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-[2px] bg-primary px-2 py-0.5 font-mono text-[11px] text-primary-foreground">
                <Play className="h-3 w-3" />
                {formatDuration(featuredVideo.durationSeconds) ?? "Watch"}
              </span>
            </div>
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
                {featuredVideo.channelName}
              </p>
              <h2 className="font-heading text-2xl font-extrabold leading-tight">
                {featuredVideo.title}
              </h2>
              {featuredVideo.description && (
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {featuredVideo.description}
                </p>
              )}
            </div>
          </Link>
        </section>
      )}

      {/* Local Continue Watching Strip (if any) */}
      <ContinueWatchingStrip />

      {/* 1. First Block: Big Long-Form Videos */}
      <section className="space-y-4">
        <VideoGrid
          videos={topVideos}
          channelThumbnails={channelThumbnails}
          emptyMessage="No videos indexed yet. Approved channel uploads will appear here."
        />
      </section>

      {/* 2. Middle Block: Shorts Shelf (< 2m) */}
      <ShortsShelf shorts={shorts} />

      {/* 3. Lower Block: More Long-Form Videos */}
      {bottomVideos.length > 0 && (
        <section className="space-y-4">
          <VideoGrid
            videos={bottomVideos}
            channelThumbnails={channelThumbnails}
          />
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/latest" />}
            >
              Browse All Latest Videos
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* Curated Series */}
      {series.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b-2 border-primary pb-2">
            <h2 className="font-heading text-xl font-extrabold tracking-tight">
              Curated Series
            </h2>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/series" />}
            >
              All series
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {series.map((s) => (
              <Link key={s.id} href={`/series/${s.slug}`}>
                <div className="riso-card riso-card-interactive h-full p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-primary">
                      <Layers className="h-3.5 w-3.5" />
                      Series
                    </span>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {s.videoIds.length} videos
                    </Badge>
                  </div>
                  <h3 className="font-heading text-lg font-bold leading-snug">
                    {s.title}
                  </h3>
                  {s.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {s.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Approved Channels */}
      {channels.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b-2 border-primary pb-2">
            <h2 className="font-heading text-xl font-extrabold tracking-tight">
              Approved Channels
            </h2>
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/channels" />}
            >
              All channels
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {channels.map((channel) => (
              <Link
                key={channel.youtubeChannelId}
                href={`/channels/${channel.youtubeChannelId}`}
              >
                <div className="riso-card riso-card-interactive flex h-full items-center gap-3 p-3.5">
                  {channel.thumbnailUrl ? (
                    <Image
                      src={channel.thumbnailUrl}
                      alt={channel.name}
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-full border-2 border-primary object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-muted">
                      <Tv className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-semibold">
                      {channel.name}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-muted-foreground">
                      {channel.videoCountIndexed} videos
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
