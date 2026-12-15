import "server-only";
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { mapVideoDoc } from "@/repositories/videos/video-repository";
import type { PersonalPlaylist, UserPreferences } from "@/types/personal";
import type { Video } from "@/types/video";

const PREFERENCES_COLLECTION = "userPreferences";
const PLAYLISTS_COLLECTION = "playlists";
const VIDEOS_COLLECTION = "videos";
const MAX_HISTORY_ITEMS = 100;

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function defaultPreferences(uid: string): UserPreferences {
  return {
    uid,
    watchLaterIds: [],
    favoriteIds: [],
    historyEnabled: false,
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

function mapPreferencesDoc(
  uid: string,
  data: DocumentData | undefined
): UserPreferences {
  if (!data) return defaultPreferences(uid);
  return {
    uid,
    watchLaterIds: Array.isArray(data.watchLaterIds)
      ? data.watchLaterIds.filter((v): v is string => typeof v === "string")
      : [],
    favoriteIds: Array.isArray(data.favoriteIds)
      ? data.favoriteIds.filter((v): v is string => typeof v === "string")
      : [],
    historyEnabled: data.historyEnabled === true,
    history: Array.isArray(data.history)
      ? data.history
          .filter(
            (h): h is { videoId: string; watchedAt: unknown } =>
              typeof h === "object" &&
              h !== null &&
              typeof h.videoId === "string"
          )
          .map((h) => ({
            videoId: h.videoId,
            watchedAt: toIsoString(h.watchedAt),
          }))
      : [],
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapPlaylistDoc(
  doc: QueryDocumentSnapshot<DocumentData>
): PersonalPlaylist {
  const data = doc.data();
  return {
    id: doc.id,
    ownerUid: typeof data.ownerUid === "string" ? data.ownerUid : "",
    name: typeof data.name === "string" ? data.name : "Untitled Playlist",
    description:
      typeof data.description === "string" ? data.description : undefined,
    videoIds: Array.isArray(data.videoIds)
      ? data.videoIds.filter((v): v is string => typeof v === "string")
      : [],
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function getUserPreferences(
  uid: string
): Promise<UserPreferences> {
  if (!isFirebaseAdminConfigured()) return defaultPreferences(uid);
  const snap = await getAdminDb()
    .collection(PREFERENCES_COLLECTION)
    .doc(uid)
    .get();
  return mapPreferencesDoc(uid, snap.data());
}

export async function togglePreferenceVideoList(
  uid: string,
  field: "watchLaterIds" | "favoriteIds",
  videoId: string
): Promise<UserPreferences> {
  const db = getAdminDb();
  const ref = db.collection(PREFERENCES_COLLECTION).doc(uid);
  const current = await getUserPreferences(uid);
  const exists = current[field].includes(videoId);

  await ref.set(
    {
      uid,
      [field]: exists
        ? FieldValue.arrayRemove(videoId)
        : FieldValue.arrayUnion(videoId),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return getUserPreferences(uid);
}

export async function setHistoryEnabledFlag(
  uid: string,
  enabled: boolean
): Promise<UserPreferences> {
  const db = getAdminDb();
  await db
    .collection(PREFERENCES_COLLECTION)
    .doc(uid)
    .set(
      {
        uid,
        historyEnabled: enabled,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  return getUserPreferences(uid);
}

export async function recordWatchHistoryEntry(
  uid: string,
  videoId: string
): Promise<UserPreferences> {
  const current = await getUserPreferences(uid);
  if (!current.historyEnabled) return current;

  const filtered = current.history.filter((h) => h.videoId !== videoId);
  const nextHistory = [
    { videoId, watchedAt: new Date().toISOString() },
    ...filtered,
  ].slice(0, MAX_HISTORY_ITEMS);

  await getAdminDb()
    .collection(PREFERENCES_COLLECTION)
    .doc(uid)
    .set(
      {
        uid,
        history: nextHistory,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  return getUserPreferences(uid);
}

export async function clearWatchHistoryEntries(
  uid: string
): Promise<UserPreferences> {
  await getAdminDb()
    .collection(PREFERENCES_COLLECTION)
    .doc(uid)
    .set(
      {
        uid,
        history: [],
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  return getUserPreferences(uid);
}

export async function listPersonalPlaylists(
  uid: string
): Promise<PersonalPlaylist[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(PLAYLISTS_COLLECTION)
    .where("ownerUid", "==", uid)
    .get();
  return snap.docs
    .map(mapPlaylistDoc)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createPersonalPlaylist(
  uid: string,
  input: { name: string; description?: string }
): Promise<PersonalPlaylist> {
  const db = getAdminDb();
  const ref = db.collection(PLAYLISTS_COLLECTION).doc();
  await ref.set({
    ownerUid: uid,
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    videoIds: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  const created = await ref.get();
  return mapPlaylistDoc(created as QueryDocumentSnapshot<DocumentData>);
}

export async function updatePersonalPlaylistVideo(
  uid: string,
  playlistId: string,
  action: "add" | "remove",
  videoId: string
): Promise<PersonalPlaylist | null> {
  const db = getAdminDb();
  const ref = db.collection(PLAYLISTS_COLLECTION).doc(playlistId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.ownerUid !== uid) {
    return null;
  }

  await ref.update({
    videoIds:
      action === "add"
        ? FieldValue.arrayUnion(videoId)
        : FieldValue.arrayRemove(videoId),
    updatedAt: FieldValue.serverTimestamp(),
  });

  const updated = await ref.get();
  return mapPlaylistDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export async function deletePersonalPlaylist(
  uid: string,
  playlistId: string
): Promise<boolean> {
  const db = getAdminDb();
  const ref = db.collection(PLAYLISTS_COLLECTION).doc(playlistId);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.ownerUid !== uid) {
    return false;
  }
  await ref.delete();
  return true;
}

export async function getVideosMapByIds(
  videoIds: string[]
): Promise<Record<string, Video>> {
  if (videoIds.length === 0 || !isFirebaseAdminConfigured()) return {};
  const uniqueIds = Array.from(new Set(videoIds)).slice(0, 200);
  const db = getAdminDb();
  const refs = uniqueIds.map((id) => db.collection(VIDEOS_COLLECTION).doc(id));
  const snaps = await db.getAll(...refs);
  const map: Record<string, Video> = {};
  for (const snap of snaps) {
    if (snap.exists) {
      map[snap.id] = mapVideoDoc(snap as QueryDocumentSnapshot<DocumentData>);
    }
  }
  return map;
}
