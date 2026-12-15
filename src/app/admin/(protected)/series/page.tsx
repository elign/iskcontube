import { SeriesManager } from "@/components/admin/series-manager";
import { listAllSeries } from "@/repositories/series/series-repository";

export const dynamic = "force-dynamic";

export default async function AdminSeriesPage() {
  const series = await listAllSeries();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Public Series</h1>
        <p className="text-sm text-muted-foreground">
          Create ordered study series and curated collections for public
          visitors.
        </p>
      </div>

      <SeriesManager initialSeries={series} />
    </div>
  );
}
