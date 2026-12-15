import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles, Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { VideoGrid } from "@/components/videos/video-grid";
import { getHomepageData } from "@/services/public-library-service";

export const revalidate = 60;

export default async function HomePage() {
  const { latestVideos, categories, channels } = await getHomepageData();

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

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">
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

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">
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
          <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            No approved channels yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((channel) => (
              <Link
                key={channel.youtubeChannelId}
                href={`/channels/${channel.youtubeChannelId}`}
              >
                <Card className="h-full hover:border-primary/50 transition-colors">
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                    {channel.thumbnailUrl ? (
                      <Image
                        src={channel.thumbnailUrl}
                        alt={channel.name}
                        width={44}
                        height={44}
                        className="h-11 w-11 rounded-full object-cover border shrink-0"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted border">
                        <Tv className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {channel.name}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {channel.videoCountIndexed} videos
                      </p>
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
