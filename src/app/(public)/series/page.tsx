import Link from "next/link";
import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { listPublishedSeries } from "@/repositories/series/series-repository";

export const dynamic = "force-dynamic";

export default async function PublicSeriesPage() {
  const seriesList = await listPublishedSeries();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold tracking-tight">
          Curated Series
        </h1>
        <p className="text-sm text-muted-foreground">
          Ordered multi-part study series and collections curated by the
          administrator.
        </p>
      </div>

      {seriesList.length === 0 ? (
        <div className="riso-card py-12 text-center text-sm text-muted-foreground">
          No curated series published yet.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {seriesList.map((series) => (
            <Link key={series.id} href={`/series/${series.slug}`}>
              <div className="riso-card riso-card-interactive h-full p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-primary">
                    <Layers className="h-3.5 w-3.5" />
                    Series
                  </span>
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    {series.videoIds.length} episodes
                  </Badge>
                </div>
                <h2 className="font-heading text-xl font-bold leading-snug">
                  {series.title}
                </h2>
                {series.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {series.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
