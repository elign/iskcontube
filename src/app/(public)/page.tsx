import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers, Play, Sparkles, Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ContinueWatchingStrip } from "@/components/videos/continue-watching-strip";
import { VideoGrid } from "@/components/videos/video-grid";
import { formatDuration } from "@/lib/utils/duration";
import { getHomepageData } from "@/services/public-library-service";

export const revalidate = 60;

export default async function HomePage() {
  const { latestVideos, categories, channels, featuredVideo, series } =
    await getHomepageData();

  return (
    <div className="space-y-10">
      <section className="riso-card riso-grain relative overflow-hidden p-6 sm:p-10">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-none border border-primary bg-secondary px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-secondary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
            00 &middot; Curated Spiritual Library
          </div>
          <h1 className="font-heading text-4xl font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-5xl">
            Peaceful, distraction-free spiritual wisdom.
          </h1>
          <p className="max-w-[62ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
            Watch kirtans, Bhagavad-gita &amp; Srimad-Bhagavatam classes, and
            devotional talks from approved channels only—free from algorithmic
            clutter.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/categories/${cat.slug}`}>
                <Badge
                  variant="secondary"
                  className="cursor-pointer rounded-none border border-primary/50 bg-secondary px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-secondary-foreground transition-all duration-120 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent hover:text-accent-foreground hover:shadow-[2px_2px_0_rgba(255,72,160,0.85)]"
                >
                  {cat.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </section>

      {featuredVideo && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] text-primary">
            <span>01 &middot; Featured Selection</span>
          </div>
          <Link
            href={`/watch/${featuredVideo.youtubeVideoId}`}
            className="riso-card riso-card-interactive grid gap-5 p-4 sm:grid-cols-[280px_1fr] sm:items-center"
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

      <ContinueWatchingStrip />

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b-2 border-primary pb-2">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight">
            Latest Videos
          </h2>
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/latest" />}
          >
            View all
            <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>

        <VideoGrid
          videos={latestVideos}
          emptyMessage="No videos indexed yet. Approved channel uploads will appear here."
        />
      </section>

      {series.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b-2 border-primary pb-2">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight">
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

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b-2 border-primary pb-2">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight">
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

        {channels.length === 0 ? (
          <div className="riso-card py-10 text-center text-sm text-muted-foreground">
            No approved channels yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((channel) => (
              <Link
                key={channel.youtubeChannelId}
                href={`/channels/${channel.youtubeChannelId}`}
              >
                <div className="riso-card riso-card-interactive flex h-full items-center gap-3 p-4">
                  {channel.thumbnailUrl ? (
                    <Image
                      src={channel.thumbnailUrl}
                      alt={channel.name}
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 rounded-full border-2 border-primary object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-muted">
                      <Tv className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-heading text-base font-semibold">
                      {channel.name}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                      {channel.videoCountIndexed} videos
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
