import { CategoryManager } from "@/components/admin/category-manager";
import { getAdminCategories } from "@/services/category-service";
import { getAdminChannels } from "@/services/channel-service";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const [categories, channels] = await Promise.all([
    getAdminCategories(),
    getAdminChannels(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-muted-foreground">
          Create, edit, reorder, and assign approved channels to categories.
        </p>
      </div>

      <CategoryManager
        initialCategories={categories}
        initialChannels={channels}
      />
    </div>
  );
}
