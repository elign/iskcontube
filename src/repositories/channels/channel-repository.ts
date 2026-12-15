import "server-only";
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { ApproveChannelInput, UpdateChannelInput } from "@/lib/validation/channel";
import type { Channel, ChannelImportStatus } from "@/types/channel";

const CHANNELS_COLLECTION = "channels";
const VIDEOS_COLLECTION = "videos";
const SYNC_JOBS_COLLECTION = "syncJobs";
const BATCH_LIMIT = 450;

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapChannelDoc(doc: QueryDocumentSnapshot<DocumentData>): Channel {
  const data = doc.data();
  return {
    youtubeChannelId: doc.id,
    name: typeof data.name === "string" ? data.name : "Untitled Channel",
    description: typeof data.description === "string" ? data.description : "",
    thumbnailUrl:
      typeof data.thumbnailUrl === "string" ? data.thumbnailUrl : undefined,
    channelUrl: typeof data.channelUrl === "string" ? data.channelUrl : "",
    uploadsPlaylistId:
      typeof data.uploadsPlaylistId === "string" ? data.uploadsPlaylistId : "",
    categoryIds: Array.isArray(data.categoryIds)
      ? data.categoryIds.filter((c): c is string => typeof c === "string")
      : [],
    isActive: data.isActive === true,
    importStatus: (typeof data.importStatus === "string"
      ? data.importStatus
      : "pending") as ChannelImportStatus,
    videoCountIndexed:
      typeof data.videoCountIndexed === "number" ? data.videoCountIndexed : 0,
    lastSyncedAt: data.lastSyncedAt ? toIsoString(data.lastSyncedAt) : null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

async function batchUpdateChannelVideos(
  youtubeChannelId: string,
  fields: Record<string, unknown>
): Promise<void> {
  const db = getAdminDb();
  let lastDoc: QueryDocumentSnapshot<DocumentData> | undefined;

  while (true) {
    let query = db
      .collection(VIDEOS_COLLECTION)
      .where("channelId", "==", youtubeChannelId)
      .limit(BATCH_LIMIT);

    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snap = await query.get();
    if (snap.empty) break;

    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.update(doc.ref, {
        ...fields,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();

    if (snap.size < BATCH_LIMIT) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
}

async function batchDeleteByChannelId(
  collectionName: string,
  youtubeChannelId: string
): Promise<void> {
  const db = getAdminDb();
  while (true) {
    const snap = await db
      .collection(collectionName)
      .where("channelId", "==", youtubeChannelId)
      .limit(BATCH_LIMIT)
      .get();

    if (snap.empty) break;

    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.delete(doc.ref);
    }
    await batch.commit();

    if (snap.size < BATCH_LIMIT) break;
  }
}

export async function getChannelById(
  youtubeChannelId: string
): Promise<Channel | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const doc = await getAdminDb()
    .collection(CHANNELS_COLLECTION)
    .doc(youtubeChannelId)
    .get();
  if (!doc.exists) return null;
  return mapChannelDoc(doc as QueryDocumentSnapshot<DocumentData>);
}

export async function listAllChannels(): Promise<Channel[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(CHANNELS_COLLECTION)
    .orderBy("createdAt", "desc")
    .get();
  return snap.docs.map(mapChannelDoc);
}

export async function listActiveChannels(): Promise<Channel[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(CHANNELS_COLLECTION)
    .where("isActive", "==", true)
    .orderBy("name", "asc")
    .get();
  return snap.docs.map(mapChannelDoc);
}

export async function createApprovedChannel(
  input: ApproveChannelInput
): Promise<Channel> {
  const db = getAdminDb();
  const docRef = db.collection(CHANNELS_COLLECTION).doc(input.youtubeChannelId);

  const payload = {
    youtubeChannelId: input.youtubeChannelId,
    name: input.name,
    description: input.description,
    ...(input.thumbnailUrl ? { thumbnailUrl: input.thumbnailUrl } : {}),
    channelUrl: input.channelUrl,
    uploadsPlaylistId: input.uploadsPlaylistId,
    categoryIds: input.categoryIds,
    isActive: true,
    importStatus: "pending" as ChannelImportStatus,
    videoCountIndexed: 0,
    lastSyncedAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  // .create() fails atomically if the document already exists
  await docRef.create(payload);

  const created = await docRef.get();
  return mapChannelDoc(created as QueryDocumentSnapshot<DocumentData>);
}

export async function updateChannelRecord(
  youtubeChannelId: string,
  input: UpdateChannelInput
): Promise<Channel | null> {
  const db = getAdminDb();
  const docRef = db.collection(CHANNELS_COLLECTION).doc(youtubeChannelId);
  const existing = await docRef.get();
  if (!existing.exists) return null;

  await docRef.update({
    name: input.name,
    description: input.description,
    categoryIds: input.categoryIds,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batchUpdateChannelVideos(youtubeChannelId, {
    channelName: input.name,
    categoryIds: input.categoryIds,
  });

  const updated = await docRef.get();
  return mapChannelDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export async function setChannelActiveStatus(
  youtubeChannelId: string,
  isActive: boolean
): Promise<Channel | null> {
  const db = getAdminDb();
  const docRef = db.collection(CHANNELS_COLLECTION).doc(youtubeChannelId);
  const existing = await docRef.get();
  if (!existing.exists) return null;

  await docRef.update({
    isActive,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batchUpdateChannelVideos(youtubeChannelId, {
    channelActive: isActive,
  });

  const updated = await docRef.get();
  return mapChannelDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export async function setChannelImportState(
  youtubeChannelId: string,
  state: {
    importStatus: ChannelImportStatus;
    videoCountIndexed?: number;
    markSynced?: boolean;
  }
): Promise<void> {
  const db = getAdminDb();
  const payload: Record<string, unknown> = {
    importStatus: state.importStatus,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (state.videoCountIndexed !== undefined) {
    payload.videoCountIndexed = state.videoCountIndexed;
  }
  if (state.markSynced) {
    payload.lastSyncedAt = FieldValue.serverTimestamp();
  }
  await db
    .collection(CHANNELS_COLLECTION)
    .doc(youtubeChannelId)
    .update(payload);
}

export async function deleteChannelAndAssociatedData(
  youtubeChannelId: string
): Promise<boolean> {
  const db = getAdminDb();
  const docRef = db.collection(CHANNELS_COLLECTION).doc(youtubeChannelId);
  const existing = await docRef.get();
  if (!existing.exists) return false;

  await batchDeleteByChannelId(VIDEOS_COLLECTION, youtubeChannelId);
  await batchDeleteByChannelId(SYNC_JOBS_COLLECTION, youtubeChannelId);
  await docRef.delete();

  return true;
}
