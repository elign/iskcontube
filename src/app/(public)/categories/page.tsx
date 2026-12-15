import Link from "next/link";
import { FolderTree } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getPublicCategoriesWithCounts } from "@/services/public-library-service";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await getPublicCategoriesWithCounts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Browse curated topics managed by the administrator.
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          No categories configured yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/categories/${cat.slug}`}>
              <Card className="h-full hover:border-primary/50 transition-colors">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FolderTree className="h-4 w-4 text-primary" />
                    {cat.name}
                  </CardTitle>
                </CardHeader>
                {cat.description && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {cat.description}
                    </p>
                  </CardContent>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
