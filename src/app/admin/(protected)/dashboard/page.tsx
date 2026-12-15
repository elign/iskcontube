import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { getPacificDateKey } from "@/lib/youtube/quota";

export const dynamic = "force-dynamic";

interface DashboardStats {
  configured: boolean;
  approvedChannels: number;
  indexedVideos: number;
  visibleVideos: number;
  hiddenVideos: number;
  categories: number;
  pendingJobs: number;
  failedJobs: number;
  quotaUnitsToday: number;
  lastSyncAt: string | null;
}

async function loadDashboardStats(): Promise<DashboardStats> {
  if (!isFirebaseAdminConfigured()) {
    return {
      configured: false,
      approvedChannels: 0,
      indexedVideos: 0,
      visibleVideos: 0,
      hiddenVideos: 0,
      categories: 0,
      pendingJobs: 0,
      failedJobs: 0,
      quotaUnitsToday: 0,
      lastSyncAt: null,
    };
  }

  const db = getAdminDb();
  const dateKey = getPacificDateKey();

  const [
    channelsSnap,
    videosSnap,
    visibleSnap,
    hiddenSnap,
    categoriesSnap,
    pendingJobsSnap,
    failedJobsSnap,
    quotaDoc,
    lastSyncSnap,
  ] = await Promise.all([
    db.collection("channels").where("isActive", "==", true).count().get(),
    db.collection("videos").count().get(),
    db
      .collection("videos")
      .where("channelActive", "==", true)
      .where("moderationStatus", "==", "visible")
      .where("availabilityStatus", "==", "available")
      .count()
      .get(),
    db
      .collection("videos")
      .where("moderationStatus", "==", "hidden")
      .count()
      .get(),
    db.collection("categories").count().get(),
    db
      .collection("syncJobs")
      .where("status", "in", ["pending", "running", "paused"])
      .count()
      .get(),
    db.collection("syncJobs").where("status", "==", "failed").count().get(),
    db.collection("quotaUsage").doc(dateKey).get(),
    db
      .collection("syncLogs")
      .orderBy("createdAt", "desc")
      .limit(1)
      .get(),
  ]);

  const quotaUnitsToday =
    typeof quotaDoc.data()?.unitsUsed === "number"
      ? quotaDoc.data()!.unitsUsed
      : 0;

  let lastSyncAt: string | null = null;
  if (!lastSyncSnap.empty) {
    const ts = lastSyncSnap.docs[0].data()?.createdAt;
    if (ts && typeof ts.toDate === "function") {
      lastSyncAt = ts.toDate().toLocaleString();
    }
  }

  return {
    configured: true,
    approvedChannels: channelsSnap.data().count,
    indexedVideos: videosSnap.data().count,
    visibleVideos: visibleSnap.data().count,
    hiddenVideos: hiddenSnap.data().count,
    categories: categoriesSnap.data().count,
    pendingJobs: pendingJobsSnap.data().count,
    failedJobs: failedJobsSnap.data().count,
    quotaUnitsToday,
    lastSyncAt,
  };
}

export default async function AdminDashboardPage() {
  const stats = await loadDashboardStats();

  const cards = [
    { label: "Approved Channels", value: stats.approvedChannels },
    { label: "Indexed Videos", value: stats.indexedVideos },
    { label: "Visible Videos", value: stats.visibleVideos },
    { label: "Hidden Videos", value: stats.hiddenVideos },
    { label: "Categories", value: stats.categories },
    { label: "Pending / Incomplete Imports", value: stats.pendingJobs },
    { label: "Failed Sync Jobs", value: stats.failedJobs },
    {
      label: "YouTube Quota Today (PT)",
      value: `${stats.quotaUnitsToday.toLocaleString()} / 10,000`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Real-time overview of your curated IskconTube library.
          </p>
        </div>
        {stats.lastSyncAt && (
          <p className="text-xs text-muted-foreground">
            Last sync: {stats.lastSyncAt}
          </p>
        )}
      </div>

      {!stats.configured && (
        <Alert>
          <AlertDescription>
            Firebase Admin SDK is not configured yet. Add your credentials in{" "}
            <code>.env.local</code> to load live Firestore statistics.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
