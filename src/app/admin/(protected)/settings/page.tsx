import { LibrarySettingsForm } from "@/components/admin/library-settings-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isFirebaseClientConfigured } from "@/lib/config/public-env";
import {
  getAdminAllowlist,
  getCronSecret,
  getYouTubeApiKey,
} from "@/lib/config/server-env";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { getPacificDateKey } from "@/lib/youtube/quota";
import { getLibrarySettings } from "@/repositories/settings/settings-repository";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const clientOk = isFirebaseClientConfigured();
  const adminOk = isFirebaseAdminConfigured();
  const youtubeOk = getYouTubeApiKey() !== null;
  const cronOk = getCronSecret() !== null;
  const allowlist = getAdminAllowlist();
  const allowlistConfigured =
    allowlist.uids.size > 0 || allowlist.emails.size > 0;
  const librarySettings = await getLibrarySettings();

  let quota = {
    date: getPacificDateKey(),
    unitsUsed: 0,
    channelsCalls: 0,
    playlistItemsCalls: 0,
    videosCalls: 0,
  };

  if (adminOk) {
    const doc = await getAdminDb()
      .collection("quotaUsage")
      .doc(quota.date)
      .get();
    const data = doc.data();
    if (data) {
      quota = {
        date: quota.date,
        unitsUsed: typeof data.unitsUsed === "number" ? data.unitsUsed : 0,
        channelsCalls:
          typeof data.channelsCalls === "number" ? data.channelsCalls : 0,
        playlistItemsCalls:
          typeof data.playlistItemsCalls === "number"
            ? data.playlistItemsCalls
            : 0,
        videosCalls:
          typeof data.videosCalls === "number" ? data.videosCalls : 0,
      };
    }
  }

  const checks = [
    { label: "Firebase Client SDK", ok: clientOk },
    { label: "Firebase Admin SDK", ok: adminOk },
    { label: "Admin Allowlist (ADMIN_UIDS / ADMIN_EMAILS)", ok: allowlistConfigured },
    { label: "YouTube Data API v3 Key", ok: youtubeOk },
    { label: "Cron Sync Secret (CRON_SECRET)", ok: cronOk },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Environment readiness and daily YouTube API quota consumption.
        </p>
      </div>

      <LibrarySettingsForm initialSettings={librarySettings} />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Server Configuration Status</CardTitle>
          <CardDescription>
            Secrets are read from server environment variables and never exposed
            to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          {checks.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-3 text-sm"
            >
              <span>{item.label}</span>
              <Badge variant={item.ok ? "default" : "secondary"}>
                {item.ok ? "Configured" : "Missing"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            YouTube Data API Quota ({quota.date} PT)
          </CardTitle>
          <CardDescription>
            Estimated units consumed today out of the 10,000 daily free quota.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Total Units</p>
            <p className="text-xl font-bold">{quota.unitsUsed} / 10,000</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">channels.list</p>
            <p className="text-xl font-bold">{quota.channelsCalls}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">playlistItems.list</p>
            <p className="text-xl font-bold">{quota.playlistItemsCalls}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">videos.list</p>
            <p className="text-xl font-bold">{quota.videosCalls}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
