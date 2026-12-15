"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Play, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SyncJob, SyncLog } from "@/types/sync";

interface SyncJobsPanelProps {
  initialJobs: SyncJob[];
  initialLogs: SyncLog[];
}

export function SyncJobsPanel({
  initialJobs,
  initialLogs,
}: SyncJobsPanelProps) {
  const [jobs, setJobs] = React.useState<SyncJob[]>(initialJobs);
  const [logs, setLogs] = React.useState<SyncLog[]>(initialLogs);
  const [resumingJobId, setResumingJobId] = React.useState<string | null>(null);
  const [syncingAll, setSyncingAll] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  async function refreshList() {
    const res = await fetch("/api/admin/sync/jobs");
    if (res.ok) {
      const data = (await res.json()) as { jobs: SyncJob[]; logs: SyncLog[] };
      setJobs(data.jobs);
      setLogs(data.logs);
    }
  }

  async function handleSyncAll() {
    setError(null);
    setStatusMessage(null);
    setSyncingAll(true);

    try {
      const res = await fetch("/api/admin/sync/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        summary?: {
          channelsProcessed: number;
          videosAdded: number;
          videosUpdated: number;
          videosMarkedUnavailable: number;
          pausedForQuota: boolean;
        };
        error?: string;
      };
      if (!res.ok || !data.summary) {
        throw new Error(data.error ?? "Manual synchronization failed.");
      }

      const s = data.summary;
      setStatusMessage(
        `Synced ${s.channelsProcessed} active channel(s): +${s.videosAdded} new, ${s.videosUpdated} updated, ${s.videosMarkedUnavailable} marked unavailable.${s.pausedForQuota ? " Paused due to YouTube API quota." : ""}`
      );
      await refreshList();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Manual synchronization failed."
      );
    } finally {
      setSyncingAll(false);
    }
  }

  async function handleResume(job: SyncJob) {
    setError(null);
    setResumingJobId(job.id);
    try {
      let hasMore = true;
      let currentJobId = job.id;
      while (hasMore) {
        const res = await fetch("/api/admin/sync/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId: job.channelId,
            jobId: currentJobId,
          }),
        });
        const data = (await res.json()) as {
          job?: SyncJob;
          hasMore?: boolean;
          pausedForQuota?: boolean;
          error?: string;
        };
        if (!res.ok || !data.job) {
          throw new Error(data.error ?? "Failed to resume job.");
        }
        currentJobId = data.job.id;
        setJobs((prev) =>
          prev.map((j) => (j.id === data.job!.id ? data.job! : j))
        );
        if (data.pausedForQuota) {
          setError(
            data.job.errorMessage ??
              "Paused due to YouTube API quota exhaustion."
          );
          break;
        }
        hasMore = Boolean(data.hasMore);
      }
      await refreshList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resume job.");
      await refreshList();
    } finally {
      setResumingJobId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {statusMessage && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">Manual &amp; Scheduled Sync</CardTitle>
            <CardDescription>
              Daily automatic sync is configured via Vercel Hobby Cron (
              <code>0 2 * * *</code> on <code>/api/sync/cron</code>). For more
              frequent zero-cost syncs, trigger <code>/api/sync/cron</code> with{" "}
              <code>CRON_SECRET</code> from GitHub Actions or cron-job.org.
            </CardDescription>
          </div>
          <Button
            onClick={handleSyncAll}
            disabled={syncingAll || resumingJobId !== null}
            className="shrink-0"
          >
            {syncingAll ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Sync All Active Channels
          </Button>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Import &amp; Sync Jobs</CardTitle>
          <CardDescription>
            Resumable job progress persisted in Firestore. Interrupted or
            quota-paused jobs continue from their saved page token.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {jobs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No sync jobs recorded yet.
            </p>
          ) : (
            <div className="divide-y">
              {jobs.map((job) => {
                const canResume =
                  job.status === "paused" ||
                  job.status === "failed" ||
                  job.status === "running" ||
                  job.status === "pending";

                return (
                  <div
                    key={job.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{job.channelName}</span>
                        <Badge
                          variant={
                            job.status === "completed"
                              ? "default"
                              : job.status === "failed"
                                ? "destructive"
                                : "secondary"
                          }
                          className="capitalize"
                        >
                          {job.status}
                        </Badge>
                        <Badge variant="outline">{job.jobType}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {job.pagesProcessed} pages &middot; {job.videosProcessed}{" "}
                        processed &middot; {job.videosImported} imported &middot;{" "}
                        {job.videosUpdated} updated
                      </p>
                      {job.errorMessage && (
                        <p className="text-xs text-destructive">
                          {job.errorMessage}
                        </p>
                      )}
                    </div>

                    {canResume && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={resumingJobId !== null}
                        onClick={() => handleResume(job)}
                      >
                        {resumingJobId === job.id ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Resume
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Sync Logs</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No synchronization logs yet.
            </p>
          ) : (
            <div className="divide-y">
              {logs.map((log) => (
                <div key={log.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        log.status === "success"
                          ? "default"
                          : log.status === "failed"
                            ? "destructive"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {log.status}
                    </Badge>
                    <Badge variant="outline">{log.trigger}</Badge>
                    <span className="text-xs text-muted-foreground">
                      +{log.videosAdded} added &middot; {log.videosUpdated}{" "}
                      updated &middot; {log.quotaUsed} quota units
                    </span>
                  </div>
                  {log.message && (
                    <p className="text-sm text-muted-foreground">
                      {log.message}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
