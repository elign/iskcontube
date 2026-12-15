import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink, Tv, VideoOff } from "lucide-react";
import { AdminWatchActions } from "@/components/player/admin-watch-actions";
import { ShareVideoButton } from "@/components/player/share-video-button";
import { YouTubePlayer } from "@/components/player/youtube-player";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { VideoGrid } from "@/components/videos/video-grid";
import { getAdminSession } from "@/lib/auth/admin-guard";
import { formatDuration } from "@/lib/utils/duration";
import {
  getUserPreferences,
  listPersonalPlaylists,
} from "@/services/personal-service";
import { getPublicWatchData } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface WatchPageProps {
  params: Promise<{ videoId: string }>;
  searchParams: Promise<{ t?: string }>;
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

export default async function WatchPage({
  params,
  searchParams,
}: WatchPageProps) {
  const { videoId } = await params;
  const { t } = await searchParams;
  const parsedStart = t ? Number.parseInt(t, 10) : 0;
  const startSeconds =
    Number.isFinite(parsedStart) && parsedStart > 0 ? parsedStart : undefined;

  const data = await getPublicWatchData(videoId);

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

  const { video, channel, previous, next, moreFromChannel } = data;
  const durationLabel = formatDuration(video.durationSeconds);

  const adminSession = await getAdminSession();
  const adminPersonal = adminSession
    ? await Promise.all([
        getUserPreferences(adminSession.uid),
        listPersonalPlaylists(adminSession.uid),
      ])
    : null;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <YouTubePlayer
          videoId={video.youtubeVideoId}
          title={video.title}
          channelName={video.channelName}
          thumbnailUrl={video.thumbnailUrl}
          embeddable={video.embeddable}
          startSeconds={startSeconds}
        />

        <div className="space-y-3">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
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
                  className="h-10 w-10 rounded-full object-cover border shrink-0"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted border">
                  <Tv className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium group-hover:text-primary transition-colors">
                  {video.channelName}
                </p>
                <p className="text-xs text-muted-foreground">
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
                  render={<Link href={`/watch/${previous.youtubeVideoId}`} />}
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
                  render={<Link href={`/watch/${next.youtubeVideoId}`} />}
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
          <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground whitespace-pre-line">
            {video.description}
          </div>
        )}
      </div>

      {moreFromChannel.length > 0 && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">
                More from {video.channelName}
              </h2>
              <ShareVideoButton videoId={video.youtubeVideoId} />
              <Button
                variant="ghost"
                size="sm"
                nativeButton={false}
                render={<Link href={`/channels/${video.channelId}`} />}
              >
                View channel
              </Button>
            </div>
            <VideoGrid videos={moreFromChannel} />
          </section>
        </>
      )}
    </div>
  );
}
