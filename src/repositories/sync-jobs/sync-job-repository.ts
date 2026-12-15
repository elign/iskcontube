import "server-only";
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type {
  SyncJob,
  SyncJobStatus,
  SyncJobType,
  SyncLog,
} from "@/types/sync";

const SYNC_JOBS_COLLECTION = "syncJobs";
const SYNC_LOGS_COLLECTION = "syncLogs";

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapSyncJobDoc(doc: QueryDocumentSnapshot<DocumentData>): SyncJob {
  const data = doc.data();
  return {
    id: doc.id,
    channelId: typeof data.channelId === "string" ? data.channelId : "",
    channelName: typeof data.channelName === "string" ? data.channelName : "",
    jobType: (data.jobType ?? "historical_import") as SyncJobType,
    status: (data.status ?? "pending") as SyncJobStatus,
    nextPageToken:
      typeof data.nextPageToken === "string" ? data.nextPageToken : null,
    pagesProcessed:
      typeof data.pagesProcessed === "number" ? data.pagesProcessed : 0,
    videosProcessed:
      typeof data.videosProcessed === "number" ? data.videosProcessed : 0,
    videosImported:
      typeof data.videosImported === "number" ? data.videosImported : 0,
    videosUpdated:
      typeof data.videosUpdated === "number" ? data.videosUpdated : 0,
    startedAt: toIsoString(data.startedAt),
    updatedAt: toIsoString(data.updatedAt),
    completedAt: data.completedAt ? toIsoString(data.completedAt) : null,
    errorMessage:
      typeof data.errorMessage === "string" ? data.errorMessage : undefined,
  };
}

function mapSyncLogDoc(doc: QueryDocumentSnapshot<DocumentData>): SyncLog {
  const data = doc.data();
  return {
    id: doc.id,
    jobId: typeof data.jobId === "string" ? data.jobId : undefined,
    channelId: typeof data.channelId === "string" ? data.channelId : undefined,
    trigger: data.trigger === "cron" ? "cron" : "manual",
    status:
      data.status === "failed" || data.status === "partial"
        ? data.status
        : "success",
    videosAdded: typeof data.videosAdded === "number" ? data.videosAdded : 0,
    videosUpdated:
      typeof data.videosUpdated === "number" ? data.videosUpdated : 0,
    videosMarkedUnavailable:
      typeof data.videosMarkedUnavailable === "number"
        ? data.videosMarkedUnavailable
        : 0,
    quotaUsed: typeof data.quotaUsed === "number" ? data.quotaUsed : 0,
    message: typeof data.message === "string" ? data.message : undefined,
    createdAt: toIsoString(data.createdAt),
  };
}

export async function createSyncJob(params: {
  channelId: string;
  channelName: string;
  jobType: SyncJobType;
}): Promise<SyncJob> {
  const db = getAdminDb();
  const ref = db.collection(SYNC_JOBS_COLLECTION).doc();
  await ref.set({
    channelId: params.channelId,
    channelName: params.channelName,
    jobType: params.jobType,
    status: "running" as SyncJobStatus,
    nextPageToken: null,
    pagesProcessed: 0,
    videosProcessed: 0,
    videosImported: 0,
    videosUpdated: 0,
    startedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    completedAt: null,
  });

  const snap = await ref.get();
  return mapSyncJobDoc(snap as QueryDocumentSnapshot<DocumentData>);
}

export async function getSyncJobById(jobId: string): Promise<SyncJob | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection(SYNC_JOBS_COLLECTION)
    .doc(jobId)
    .get();
  if (!snap.exists) return null;
  return mapSyncJobDoc(snap as QueryDocumentSnapshot<DocumentData>);
}

export async function getResumableJobForChannel(
  channelId: string,
  jobType: SyncJobType
): Promise<SyncJob | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection(SYNC_JOBS_COLLECTION)
    .where("channelId", "==", channelId)
    .where("jobType", "==", jobType)
    .where("status", "in", ["pending", "running", "paused", "failed"])
    .orderBy("updatedAt", "desc")
    .limit(1)
    .get();

  if (snap.empty) return null;
  return mapSyncJobDoc(snap.docs[0]);
}

export async function updateSyncJob(
  jobId: string,
  patch: {
    status?: SyncJobStatus;
    nextPageToken?: string | null;
    pagesProcessed?: number;
    videosProcessed?: number;
    videosImported?: number;
    videosUpdated?: number;
    completedAt?: boolean;
    errorMessage?: string | null;
  }
): Promise<SyncJob> {
  const db = getAdminDb();
  const ref = db.collection(SYNC_JOBS_COLLECTION).doc(jobId);

  const payload: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.nextPageToken !== undefined)
    payload.nextPageToken = patch.nextPageToken;
  if (patch.pagesProcessed !== undefined)
    payload.pagesProcessed = patch.pagesProcessed;
  if (patch.videosProcessed !== undefined)
    payload.videosProcessed = patch.videosProcessed;
  if (patch.videosImported !== undefined)
    payload.videosImported = patch.videosImported;
  if (patch.videosUpdated !== undefined)
    payload.videosUpdated = patch.videosUpdated;
  if (patch.completedAt) payload.completedAt = FieldValue.serverTimestamp();
  if (patch.errorMessage !== undefined) {
    payload.errorMessage = patch.errorMessage ?? FieldValue.delete();
  }

  await ref.update(payload);
  const snap = await ref.get();
  return mapSyncJobDoc(snap as QueryDocumentSnapshot<DocumentData>);
}

export async function listSyncJobs(limit = 50): Promise<SyncJob[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(SYNC_JOBS_COLLECTION)
    .orderBy("updatedAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map(mapSyncJobDoc);
}

export async function listPausedHistoricalJobs(limit = 3): Promise<SyncJob[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(SYNC_JOBS_COLLECTION)
    .where("jobType", "==", "historical_import")
    .where("status", "==", "paused")
    .limit(limit)
    .get();
  return snap.docs.map(mapSyncJobDoc);
}

export async function createSyncLog(params: {
  jobId?: string;
  channelId?: string;
  trigger: "manual" | "cron";
  status: "success" | "partial" | "failed";
  videosAdded: number;
  videosUpdated: number;
  videosMarkedUnavailable?: number;
  quotaUsed: number;
  message?: string;
}): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;
  await getAdminDb().collection(SYNC_LOGS_COLLECTION).add({
    ...(params.jobId ? { jobId: params.jobId } : {}),
    ...(params.channelId ? { channelId: params.channelId } : {}),
    trigger: params.trigger,
    status: params.status,
    videosAdded: params.videosAdded,
    videosUpdated: params.videosUpdated,
    videosMarkedUnavailable: params.videosMarkedUnavailable ?? 0,
    quotaUsed: params.quotaUsed,
    ...(params.message ? { message: params.message } : {}),
    createdAt: FieldValue.serverTimestamp(),
  });
}

export async function listSyncLogs(limit = 50): Promise<SyncLog[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(SYNC_LOGS_COLLECTION)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map(mapSyncLogDoc);
}
