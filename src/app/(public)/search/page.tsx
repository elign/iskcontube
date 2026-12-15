import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShortsShelf } from "@/components/videos/shorts-shelf";
import { VideoGrid } from "@/components/videos/video-grid";
import { cn } from "@/lib/utils";
import {
  getPublicChannelThumbnails,
  searchLibrary,
} from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{ q?: string; type?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", type: rawType } = await searchParams;
  const trimmed = q.trim();
  const type =
    rawType === "videos" || rawType === "shorts" ? rawType : "all";
  const format =
    type === "videos" ? "normal" : type === "shorts" ? "shorts" : "all";

  const [results, channelThumbnails] = trimmed
    ? await Promise.all([
        searchLibrary(trimmed, format),
        getPublicChannelThumbnails(),
      ])
    : [[], {}];

  const longVideos = results.filter((v) => !v.isShort);
  const shortVideos = results.filter((v) => v.isShort);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
          Search Library
        </h1>
        <p className="text-sm text-muted-foreground">
          Search operates exclusively on IskconTube&apos;s indexed approved
          videos.
        </p>
      </div>

      <form
        method="GET"
        action="/search"
        role="search"
        className="flex max-w-xl gap-2"
      >
        <input type="hidden" name="type" value={type} />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            type="search"
            defaultValue={trimmed}
            placeholder="Search by title, description, or channel..."
            aria-label="Search approved videos"
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      {trimmed && (
        <div className="flex gap-2 border-b-2 border-primary pb-2">
          {(["all", "videos", "shorts"] as const).map((tabKey) => (
            <Link
              key={tabKey}
              href={`/search?q=${encodeURIComponent(trimmed)}&type=${tabKey}`}
              className={cn(
                "rounded-[2px] border-2 px-3.5 py-1 font-mono text-xs uppercase tracking-[0.06em]",
                type === tabKey
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {tabKey === "all"
                ? "All"
                : tabKey === "videos"
                  ? "Videos"
                  : "Shorts (<2m)"}
            </Link>
          ))}
        </div>
      )}

      {!trimmed ? (
        <div className="riso-card py-12 text-center text-sm text-muted-foreground">
          Enter keywords above to search approved videos and Shorts.
        </div>
      ) : results.length === 0 ? (
        <div className="riso-card py-12 text-center text-sm text-muted-foreground">
          No approved videos matched &ldquo;{trimmed}&rdquo;.
        </div>
      ) : (
        <div className="space-y-8">
          <p className="font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
            {results.length} result{results.length === 1 ? "" : "s"} for &ldquo;
            {trimmed}&rdquo;
          </p>

          {shortVideos.length > 0 && type !== "videos" && (
            <ShortsShelf shorts={shortVideos} />
          )}

          {longVideos.length > 0 && type !== "shorts" && (
            <VideoGrid
              videos={longVideos}
              channelThumbnails={channelThumbnails}
            />
          )}
        </div>
      )}
    </div>
  );
}
