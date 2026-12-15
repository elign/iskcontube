import { PersonalLibraryManager } from "@/components/admin/personal-library-manager";
import { requireAdmin } from "@/lib/auth/admin-guard";
import { getAdminPersonalData } from "@/services/personal-service";

export const dynamic = "force-dynamic";

export default async function AdminPersonalPage() {
  const session = await requireAdmin();
  const data = await getAdminPersonalData(session.uid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Personal Library
        </h1>
        <p className="text-sm text-muted-foreground">
          Private Watch Later, Favorites, Playlists, and Viewing History
          (administrator only).
        </p>
      </div>

      <PersonalLibraryManager
        initialPreferences={data.preferences}
        initialPlaylists={data.playlists}
        videosById={data.videosById}
      />
    </div>
  );
}
