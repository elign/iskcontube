import Image from "next/image";
import Link from "next/link";
import { Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicCategories } from "@/services/category-service";
import { getPublicChannels } from "@/services/channel-service";

export const revalidate = 120;

export default async function ChannelsPage() {
  const [channels, categories] = await Promise.all([
    getPublicChannels(),
    getPublicCategories(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Approved Channels
        </h1>
        <p className="text-sm text-muted-foreground">
          Only channels explicitly approved by the administrator appear here.
        </p>
      </div>

      {channels.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          No active approved channels yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {channels.map((channel) => (
            <Link
              key={channel.youtubeChannelId}
              href={`/channels/${channel.youtubeChannelId}`}
            >
              <Card className="riso-card-interactive h-full">
                <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                  {channel.thumbnailUrl ? (
                    <Image
                      src={channel.thumbnailUrl}
                      alt={channel.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 rounded-full object-cover border-2 border-primary shrink-0"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary border-2 border-primary">
                      <Tv className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <CardTitle className="truncate font-heading text-base">
                      {channel.name}
                    </CardTitle>
                    <p className="font-mono text-[11px] uppercase tracking-[0.04em] text-muted-foreground">
                      {channel.videoCountIndexed} videos
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {channel.description || "No description provided."}
                  </p>
                  {channel.categoryIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {channel.categoryIds.map((catId) => {
                        const name = categoryMap.get(catId);
                        return name ? (
                          <Badge key={catId} variant="secondary">
                            {name}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
