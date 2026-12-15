import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Layers,
  PlaySquare,
  Tv,
  VideoOff,
} from "lucide-react";
import { AdminWatchActions } from "@/components/player/admin-watch-actions";
import { ShareVideoButton } from "@/components/player/share-video-button";
import { VideoDescription } from "@/components/player/video-description";
import { WatchExperience } from "@/components/player/watch-experience";
import { Button } from "@/components/ui/button";
import { getAdminSession } from "@/lib/auth/admin-guard";
import { formatDuration } from "@/lib/utils/duration";
import { cn } from "@/lib/utils";
import {
  getUserPreferences,
  listPersonalPlaylists,
} from "@/services/personal-service";
import { getPublicWatchData } from "@/services/public-library-service";
import type { Video } from "@/types/video";

export const dynamic = "force-dynamic";

interface WatchPageProps {
  params: Promise<{ videoId: string }>;
  searchParams: Promise<{ t?: string; series?: string }>;
}

export async function generateMetadata({
  params,
}: WatchPageProps): Promise<Metadata> {
  const { videoId } = await params;
  const data = await getPublicWatchData(videoId);
  if (!data) {
    return { title: "Video Unavailable" };
  }
  const description = data.video.description.slice(0, 160);
  return {
    title: data.video.title,
    description,
    openGraph: {
      title: data.video.title,
      description,
      type: "video.other",
      ...(data.video.thumbnailUrl
        ? { images: [{ url: data.video.thumbnailUrl }] }
        : {}),
    },
  };
}

function CompactLibraryItem({
  video,
  label,
  seriesSlug,
  active = false,
}: {
  video: Video;
  label?: string;
  seriesSlug?: string;
  active?: boolean;
}) {
  const durationLabel = formatDuration(video.durationSeconds);
  const href = seriesSlug
    ? `/watch/${video.youtubeVideoId}?series=${encodeURIComponent(seriesSlug)}`
    : `/watch/${video.youtubeVideoId}`;

  return (
    <Link
      href={href}
      className={cn(
        "group flex gap-3 rounded-[2px] border-2 p-1.5 transition-colors",
        active
          ? "border-primary bg-secondary/70"
          : "border-transparent hover:border-primary/40 hover:bg-card"
      )}
    >
      <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-[2px] border-2 border-primary bg-muted shadow-[2px_2px_0_rgba(255,72,160,0.85)]">
        {video.thumbnailUrl ? (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            loading="lazy"
            sizes="160px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <PlaySquare className="h-5 w-5 text-muted-foreground" />
          </div>
        )}
        {durationLabel && (
          <span className="absolute right-1 bottom-1 rounded-[2px] bg-primary px-1 py-0.5 font-mono text-[10px] text-primary-foreground tabular-nums">
            {durationLabel}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        {label && (
          <span className="inline-block font-mono text-[10px] uppercase tracking-[0.06em] text-primary">
            {label}
          </span>
        )}
        <p className="line-clamp-2 font-heading text-sm font-semibold leading-snug group-hover:text-primary transition-colors">
          {video.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {video.channelName}
        </p>
        <p className="font-mono text-[10px] uppercase text-muted-foreground">
          {new Date(video.publishedAt).toLocaleDateString()}
        </p>
      </div>
    </Link>
  );
}

export default async function WatchPage({
  params,
  searchParams,
}: WatchPageProps) {
  const { videoId } = await params;
  const { t, series } = await searchParams;
  const parsedStart = t ? Number.parseInt(t, 10) : 0;
  const startSeconds =
    Number.isFinite(parsedStart) && parsedStart > 0 ? parsedStart : undefined;

  const data = await getPublicWatchData(videoId, series);

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 py-16 text-center">
        <VideoOff className="h-12 w-12 text-muted-foreground" />
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">Video Unavailable</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            This video is either hidden, unavailable on YouTube, or belongs to a
            channel that is not currently approved.
          </p>
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/" />}
        >
          Return to Home
        </Button>
      </div>
    );
  }

  const { video, channel, previous, next, moreFromChannel, activeSeries } = data;
  const durationLabel = formatDuration(video.durationSeconds);

  const adminSession = await getAdminSession().catch(() => null);
  const adminPersonal = adminSession
    ? await Promise.all([
        getUserPreferences(adminSession.uid),
        listPersonalPlaylists(adminSession.uid),
      ]).catch(() => null)
    : null;

  const buildWatchHref = (targetVideoId: string) =>
    activeSeries
      ? `/watch/${targetVideoId}?series=${encodeURIComponent(activeSeries.slug)}`
      : `/watch/${targetVideoId}`;

  const nextHref = next ? buildWatchHref(next.youtubeVideoId) : null;

  const infoAndDescription = (
    <div className="space-y-4">
      <div className="space-y-3">
        <h1 className="font-heading text-xl font-extrabold tracking-tight sm:text-2xl">
          {video.title}
        </h1>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/channels/${video.channelId}`}
            className="flex items-center gap-3 group"
          >
            {channel?.thumbnailUrl ? (
              <Image
                src={channel.thumbnailUrl}
                alt={video.channelName}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover border-2 border-primary shrink-0"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary border-2 border-primary">
                <Tv className="h-4 w-4 text-primary" />
              </div>
            )}
            <div>
              <p className="font-heading text-sm font-semibold group-hover:text-primary transition-colors">
                {video.channelName}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                Published{" "}
                <time dateTime={video.publishedAt}>
                  {new Date(video.publishedAt).toLocaleDateString()}
                </time>
                {durationLabel ? ` · ${durationLabel}` : ""}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {previous && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={buildWatchHref(previous.youtubeVideoId)} />}
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Previous
              </Button>
            )}
            {next && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={buildWatchHref(next.youtubeVideoId)} />}
              >
                Next
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            )}
            <ShareVideoButton videoId={video.youtubeVideoId} />
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeVideoId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              YouTube
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {adminPersonal && (
        <AdminWatchActions
          videoId={video.youtubeVideoId}
          initialPreferences={adminPersonal[0]}
          initialPlaylists={adminPersonal[1]}
        />
      )}

      {video.description && (
        <VideoDescription description={video.description} />
      )}
    </div>
  );

  const sidebar = (
    <aside className="space-y-4">
      {activeSeries ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b-2 border-primary pb-1.5">
            <Link
              href={`/series/${activeSeries.slug}`}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] text-primary hover:underline truncate"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{activeSeries.title}</span>
            </Link>
            <span className="font-mono text-[10px] uppercase text-muted-foreground shrink-0">
              {activeSeries.videos.length} eps
            </span>
          </div>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {activeSeries.videos.map((ep, idx) => (
              <CompactLibraryItem
                key={ep.youtubeVideoId}
                video={ep}
                seriesSlug={activeSeries.slug}
                active={ep.youtubeVideoId === video.youtubeVideoId}
                label={`EP ${String(idx + 1).padStart(2, "0")}`}
              />
            ))}
          </div>
        </div>
      ) : (
        (next || previous) && (
          <div className="space-y-2">
            <h2 className="border-b-2 border-primary pb-1.5 font-mono text-xs font-medium uppercase tracking-[0.06em] text-foreground">
              Library Queue
            </h2>
            <div className="space-y-2">
              {next && <CompactLibraryItem video={next} label="Next" />}
              {previous && (
                <CompactLibraryItem video={previous} label="Previous" />
              )}
            </div>
          </div>
        )
      )}

      {moreFromChannel.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b-2 border-primary pb-1.5">
            <h2 className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-foreground truncate">
              More from {video.channelName}
            </h2>
            <Link
              href={`/channels/${video.channelId}`}
              className="font-mono text-[10px] uppercase text-primary hover:underline shrink-0"
            >
              Channel
            </Link>
          </div>
          <div className="space-y-2">
            {moreFromChannel.map((item) => (
              <CompactLibraryItem key={item.youtubeVideoId} video={item} />
            ))}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <WatchExperience
      videoId={video.youtubeVideoId}
      title={video.title}
      channelName={video.channelName}
      thumbnailUrl={video.thumbnailUrl}
      embeddable={video.embeddable}
      startSeconds={startSeconds}
      nextHref={nextHref}
      infoAndDescription={infoAndDescription}
      sidebar={sidebar}
    />
  );
}
