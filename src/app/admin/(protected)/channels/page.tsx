import { ChannelManager } from "@/components/admin/channel-manager";
import { getAdminCategories } from "@/services/category-service";
import { getAdminChannels } from "@/services/channel-service";

export const dynamic = "force-dynamic";

export default async function AdminChannelsPage() {
  const [channels, categories] = await Promise.all([
    getAdminChannels(),
    getAdminCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Channels</h1>
        <p className="text-sm text-muted-foreground">
          Add, preview, approve, disable, and manage YouTube channels in your
          curated library.
        </p>
      </div>

      <ChannelManager initialChannels={channels} categories={categories} />
    </div>
  );
}
