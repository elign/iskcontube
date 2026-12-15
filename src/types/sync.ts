export type SyncJobType =
  | "historical_import"
  | "incremental_sync"
  | "availability_check";

export type SyncJobStatus =
  | "pending"
  | "running"
  | "paused"
  | "completed"
  | "failed";

export interface SyncJob {
  id: string;
  channelId: string;
  channelName: string;
  jobType: SyncJobType;
  status: SyncJobStatus;
  nextPageToken: string | null;
  pagesProcessed: number;
  videosProcessed: number;
  videosImported: number;
  videosUpdated: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string | null;
  errorMessage?: string;
}

export interface SyncLog {
  id: string;
  jobId?: string;
  channelId?: string;
  trigger: "manual" | "cron";
  status: "success" | "partial" | "failed";
  videosAdded: number;
  videosUpdated: number;
  videosMarkedUnavailable: number;
  quotaUsed: number;
  message?: string;
  createdAt: string;
}
