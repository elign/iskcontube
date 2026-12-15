import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VideoGrid } from "@/components/videos/video-grid";
import { searchLibrary } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "" } = await searchParams;
  const trimmed = q.trim();
  const results = trimmed ? await searchLibrary(trimmed) : [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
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

      {!trimmed ? (
        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          Enter keywords above to search approved videos.
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {results.length} result{results.length === 1 ? "" : "s"} for &ldquo;
            {trimmed}&rdquo;
          </p>
          <VideoGrid
            videos={results}
            emptyMessage={`No approved videos matched "${trimmed}".`}
          />
        </div>
      )}
    </div>
  );
}
