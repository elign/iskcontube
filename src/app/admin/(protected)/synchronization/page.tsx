import { SyncJobsPanel } from "@/components/admin/sync-jobs-panel";
import {
  listSyncJobs,
  listSyncLogs,
} from "@/repositories/sync-jobs/sync-job-repository";

export const dynamic = "force-dynamic";

export default async function AdminSynchronizationPage() {
  const [jobs, logs] = await Promise.all([listSyncJobs(50), listSyncLogs(50)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Synchronization</h1>
        <p className="text-sm text-muted-foreground">
          Monitor historical imports, resume interrupted jobs, and review sync
          logs.
        </p>
      </div>

      <SyncJobsPanel initialJobs={jobs} initialLogs={logs} />
    </div>
  );
}
