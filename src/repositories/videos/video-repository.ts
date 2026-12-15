import "server-only";
import {
  FieldValue,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { isShortDuration } from "@/lib/utils/duration";
import { buildSearchTokens, tokenizeText } from "@/lib/utils/search-tokens";
import type { YouTubeVideoDetail } from "@/lib/youtube/videos";
import type { Channel } from "@/types/channel";
import type { AvailabilityStatus, ModerationStatus, Video } from "@/types/video";

const VIDEOS_COLLECTION = "videos";

export interface UpsertBatchResult {
  importedCount: number;
  updatedCount: number;
}

export async function getExistingVideoIds(
  videoIds: string[]
): Promise<Set<string>> {
  if (videoIds.length === 0 || !isFirebaseAdminConfigured()) {
    return new Set();
  }
  const db = getAdminDb();
  const refs = videoIds.map((id) => db.collection(VIDEOS_COLLECTION).doc(id));
  const snaps = await db.getAll(...refs);
  const existing = new Set<string>();
  for (const snap of snaps) {
    if (snap.exists) {
      existing.add(snap.id);
    }
  }
  return existing;
}

export async function markVideosUnavailable(
  videoIds: string[],
  status: AvailabilityStatus = "deleted"
): Promise<number> {
  if (videoIds.length === 0 || !isFirebaseAdminConfigured()) return 0;

  const db = getAdminDb();
  const refs = videoIds.map((id) => db.collection(VIDEOS_COLLECTION).doc(id));
  const snaps = await db.getAll(...refs);

  const batch = db.batch();
  let updated = 0;

  for (const snap of snaps) {
    if (snap.exists) {
      batch.update(snap.ref, {
        availabilityStatus: status,
        lastCheckedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      updated += 1;
    }
  }

  if (updated > 0) {
    await batch.commit();
  }
  return updated;
}

export async function upsertVideosBatch(
  channel: Channel,
  videos: YouTubeVideoDetail[],
  categoryNames: string[] = [],
  minDurationSeconds = 0
): Promise<UpsertBatchResult> {
  if (videos.length === 0) {
    return { importedCount: 0, updatedCount: 0 };
  }

  const db = getAdminDb();
  const refs = videos.map((v) =>
    db.collection(VIDEOS_COLLECTION).doc(v.youtubeVideoId)
  );
  const existingSnaps = await db.getAll(...refs);
  const existingMap = new Map<string, ModerationStatus>();

  for (const snap of existingSnaps) {
    if (snap.exists) {
      const mod = snap.data()?.moderationStatus;
      existingMap.set(
        snap.id,
        mod === "hidden" ? "hidden" : "visible"
      );
    }
  }

  const batch = db.batch();
  let importedCount = 0;
  let updatedCount = 0;

  for (const video of videos) {
    const docRef = db.collection(VIDEOS_COLLECTION).doc(video.youtubeVideoId);
    const existingModeration = existingMap.get(video.youtubeVideoId);
    const isNew = existingModeration === undefined;

    if (isNew) {
      importedCount += 1;
    } else {
      updatedCount += 1;
    }

    const publishedDate = new Date(video.publishedAt);
    const publishedTimestamp = Number.isNaN(publishedDate.getTime())
      ? Timestamp.now()
      : Timestamp.fromDate(publishedDate);

    const searchTokens = buildSearchTokens({
      title: video.title,
      channelName: channel.name,
      categoryNames,
    });

    const isShortFiltered =
      isNew &&
      minDurationSeconds > 0 &&
      video.durationSeconds !== undefined &&
      video.durationSeconds < minDurationSeconds;

    const basePayload = {
      youtubeVideoId: video.youtubeVideoId,
      channelId: channel.youtubeChannelId,
      channelName: channel.name,
      channelActive: channel.isActive,
      categoryIds: channel.categoryIds,
      title: video.title,
      titleLower: video.title.toLowerCase(),
      description: video.description,
      ...(video.thumbnailUrl ? { thumbnailUrl: video.thumbnailUrl } : {}),
      publishedAt: publishedTimestamp,
      ...(video.duration ? { duration: video.duration } : {}),
      ...(video.durationSeconds !== undefined
        ? { durationSeconds: video.durationSeconds }
        : {}),
      isShort: isShortDuration(video.durationSeconds),
      embeddable: video.embeddable,
      // Preserve manual moderation status on existing videos; auto-hide Shorts if configured
      moderationStatus: existingModeration ?? (isShortFiltered ? "hidden" : "visible"),
      availabilityStatus: video.availabilityStatus,
      searchTokens,
      lastCheckedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (isNew) {
      batch.set(docRef, {
        ...basePayload,
        createdAt: FieldValue.serverTimestamp(),
      });
    } else {
      batch.set(docRef, basePayload, { merge: true });
    }
  }

  await batch.commit();
  return { importedCount, updatedCount };
}

export async function countChannelVideos(channelId: string): Promise<number> {
  if (!isFirebaseAdminConfigured()) return 0;
  const snap = await getAdminDb()
    .collection(VIDEOS_COLLECTION)
    .where("channelId", "==", channelId)
    .count()
    .get();
  return snap.data().count;
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export function mapVideoDoc(doc: QueryDocumentSnapshot<DocumentData>): Video {
  const data = doc.data();
  const durationSeconds =
    typeof data.durationSeconds === "number"
      ? data.durationSeconds
      : undefined;

  return {
    youtubeVideoId: doc.id,
    channelId: typeof data.channelId === "string" ? data.channelId : "",
    channelName: typeof data.channelName === "string" ? data.channelName : "",
    channelActive: data.channelActive === true,
    categoryIds: Array.isArray(data.categoryIds)
      ? data.categoryIds.filter((c): c is string => typeof c === "string")
      : [],
    title: typeof data.title === "string" ? data.title : "Untitled Video",
    titleLower: typeof data.titleLower === "string" ? data.titleLower : "",
    description: typeof data.description === "string" ? data.description : "",
    thumbnailUrl:
      typeof data.thumbnailUrl === "string" ? data.thumbnailUrl : undefined,
    publishedAt: toIsoString(data.publishedAt),
    duration: typeof data.duration === "string" ? data.duration : undefined,
    durationSeconds,
    isShort:
      typeof data.isShort === "boolean"
        ? data.isShort
        : isShortDuration(durationSeconds),
    embeddable: data.embeddable !== false,
    moderationStatus:
      data.moderationStatus === "hidden" ? "hidden" : "visible",
    availabilityStatus: (typeof data.availabilityStatus === "string"
      ? data.availabilityStatus
      : "available") as AvailabilityStatus,
    searchTokens: Array.isArray(data.searchTokens)
      ? data.searchTokens.filter((t): t is string => typeof t === "string")
      : [],
    lastCheckedAt: data.lastCheckedAt ? toIsoString(data.lastCheckedAt) : null,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export interface AdminVideoFilters {
  channelId?: string;
  categoryId?: string;
  moderationStatus?: ModerationStatus;
  availabilityStatus?: AvailabilityStatus;
  format?: "all" | "normal" | "shorts";
  search?: string;
  limit?: number;
  cursor?: string;
}

export async function listAdminVideos(
  filters: AdminVideoFilters = {}
): Promise<{ videos: Video[]; nextCursor: string | null }> {
  if (!isFirebaseAdminConfigured()) {
    return { videos: [], nextCursor: null };
  }

  const db = getAdminDb();
  const limit = Math.min(Math.max(filters.limit ?? 30, 1), 100);
  let query: Query<DocumentData> = db.collection(VIDEOS_COLLECTION);

  if (filters.channelId) {
    query = query.where("channelId", "==", filters.channelId);
  }
  if (filters.categoryId) {
    query = query.where("categoryIds", "array-contains", filters.categoryId);
  }
  if (filters.moderationStatus) {
    query = query.where("moderationStatus", "==", filters.moderationStatus);
  }
  if (filters.availabilityStatus) {
    query = query.where("availabilityStatus", "==", filters.availabilityStatus);
  }

  query = query.orderBy("publishedAt", "desc");

  if (filters.cursor) {
    const cursorSnap = await db
      .collection(VIDEOS_COLLECTION)
      .doc(filters.cursor)
      .get();
    if (cursorSnap.exists) {
      query = query.startAfter(cursorSnap);
    }
  }

  const fetchLimit =
    filters.search || (filters.format && filters.format !== "all")
      ? Math.min(limit * 4, 200)
      : limit + 1;
  const snap = await query.limit(fetchLimit).get();

  let videos = snap.docs.map(mapVideoDoc);
  if (filters.format === "shorts") {
    videos = videos.filter((v) => v.isShort);
  } else if (filters.format === "normal") {
    videos = videos.filter((v) => !v.isShort);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    videos = videos.filter(
      (v) =>
        v.titleLower.includes(q) ||
        v.channelName.toLowerCase().includes(q) ||
        v.youtubeVideoId.toLowerCase() === q
    );
  }

  const hasMore = videos.length > limit;
  const page = hasMore ? videos.slice(0, limit) : videos;
  const nextCursor = hasMore
    ? page[page.length - 1]?.youtubeVideoId ?? null
    : null;

  return { videos: page, nextCursor };
}

export async function setVideoModerationStatus(
  youtubeVideoId: string,
  moderationStatus: ModerationStatus
): Promise<Video | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const db = getAdminDb();
  const ref = db.collection(VIDEOS_COLLECTION).doc(youtubeVideoId);
  const existing = await ref.get();
  if (!existing.exists) return null;

  await ref.update({
    moderationStatus,
    updatedAt: FieldValue.serverTimestamp(),
  });

  const updated = await ref.get();
  return mapVideoDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export interface PublicVideoQueryOptions {
  channelId?: string;
  categoryId?: string;
  sort?: "newest" | "oldest";
  limit?: number;
  cursor?: string;
  /** "normal" excludes Shorts (< 2m), "shorts" returns only Shorts, "all" returns both. */
  format?: "normal" | "shorts" | "all";
}

function isVideoPubliclyEligible(video: Video): boolean {
  return (
    video.channelActive === true &&
    video.moderationStatus === "visible" &&
    video.availabilityStatus === "available"
  );
}

export async function listPublicVideos(
  options: PublicVideoQueryOptions = {}
): Promise<{ videos: Video[]; nextCursor: string | null }> {
  if (!isFirebaseAdminConfigured()) {
    return { videos: [], nextCursor: null };
  }

  const db = getAdminDb();
  const limit = Math.min(Math.max(options.limit ?? 24, 1), 60);
  const direction = options.sort === "oldest" ? "asc" : "desc";
  const format = options.format ?? "normal";

  let baseQuery: Query<DocumentData> = db
    .collection(VIDEOS_COLLECTION)
    .where("channelActive", "==", true)
    .where("moderationStatus", "==", "visible")
    .where("availabilityStatus", "==", "available");

  if (options.channelId) {
    baseQuery = baseQuery.where("channelId", "==", options.channelId);
  }
  if (options.categoryId) {
    baseQuery = baseQuery.where("categoryIds", "array-contains", options.categoryId);
  }

  baseQuery = baseQuery.orderBy("publishedAt", direction);

  let cursorSnap: QueryDocumentSnapshot<DocumentData> | undefined;
  if (options.cursor) {
    const snap = await db
      .collection(VIDEOS_COLLECTION)
      .doc(options.cursor)
      .get();
    if (snap.exists) {
      cursorSnap = snap as QueryDocumentSnapshot<DocumentData>;
    }
  }

  const matchesFormat = (v: Video) => {
    if (format === "shorts") return v.isShort === true;
    if (format === "normal") return v.isShort === false;
    return true;
  };

  const collected: Video[] = [];
  let hasMoreInDb = false;
  const maxScanIterations = 5;
  const scanBatchSize = Math.min(limit * 2, 60);

  for (let i = 0; i < maxScanIterations; i++) {
    let q = baseQuery;
    if (cursorSnap) {
      q = q.startAfter(cursorSnap);
    }
    const snap = await q.limit(scanBatchSize).get();
    if (snap.empty) {
      hasMoreInDb = false;
      break;
    }

    for (const doc of snap.docs) {
      const video = mapVideoDoc(doc);
      if (isVideoPubliclyEligible(video) && matchesFormat(video)) {
        collected.push(video);
        if (collected.length > limit) {
          hasMoreInDb = true;
          break;
        }
      }
    }

    if (collected.length > limit) break;

    if (snap.size < scanBatchSize) {
      hasMoreInDb = false;
      break;
    }

    cursorSnap = snap.docs[snap.docs.length - 1];
    hasMoreInDb = true;
  }

  const videos = collected.slice(0, limit);
  const nextCursor =
    hasMoreInDb && videos.length > 0
      ? videos[videos.length - 1].youtubeVideoId
      : null;

  return { videos, nextCursor };
}

export async function getPublicVideoById(
  youtubeVideoId: string
): Promise<Video | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection(VIDEOS_COLLECTION)
    .doc(youtubeVideoId)
    .get();
  if (!snap.exists) return null;
  const video = mapVideoDoc(snap as QueryDocumentSnapshot<DocumentData>);
  return isVideoPubliclyEligible(video) ? video : null;
}

export async function getAdjacentPublicVideos(video: Video): Promise<{
  previous: Video | null;
  next: Video | null;
}> {
  if (!isFirebaseAdminConfigured()) {
    return { previous: null, next: null };
  }

  const db = getAdminDb();
  const currentSnap = await db
    .collection(VIDEOS_COLLECTION)
    .doc(video.youtubeVideoId)
    .get();
  if (!currentSnap.exists) {
    return { previous: null, next: null };
  }

  const baseQuery = db
    .collection(VIDEOS_COLLECTION)
    .where("channelActive", "==", true)
    .where("moderationStatus", "==", "visible")
    .where("availabilityStatus", "==", "available");

  try {
    const [prevSnap, nextSnap] = await Promise.all([
      baseQuery
        .orderBy("publishedAt", "asc")
        .startAfter(currentSnap)
        .limit(10)
        .get(),
      baseQuery
        .orderBy("publishedAt", "desc")
        .startAfter(currentSnap)
        .limit(10)
        .get(),
    ]);

    const targetIsShort = video.isShort;
    const prevMatch = prevSnap.docs
      .map(mapVideoDoc)
      .find((v) => isVideoPubliclyEligible(v) && v.isShort === targetIsShort);
    const nextMatch = nextSnap.docs
      .map(mapVideoDoc)
      .find((v) => isVideoPubliclyEligible(v) && v.isShort === targetIsShort);

    return {
      previous: prevMatch ?? null,
      next: nextMatch ?? null,
    };
  } catch {
    return { previous: null, next: null };
  }
}

export async function searchPublicVideos(
  queryText: string,
  limit = 24,
  format: "all" | "normal" | "shorts" = "all"
): Promise<Video[]> {
  if (!isFirebaseAdminConfigured()) return [];

  const trimmed = queryText.trim();
  if (!trimmed) return [];

  const tokens = tokenizeText(trimmed).slice(0, 10);
  if (tokens.length === 0) return [];

  const db = getAdminDb();
  const snap = await db
    .collection(VIDEOS_COLLECTION)
    .where("channelActive", "==", true)
    .where("moderationStatus", "==", "visible")
    .where("availabilityStatus", "==", "available")
    .where("searchTokens", "array-contains-any", tokens)
    .orderBy("publishedAt", "desc")
    .limit(80)
    .get();

  const lowerQuery = trimmed.toLowerCase();
  const candidates = snap.docs.map(mapVideoDoc).filter((v) => {
    if (!isVideoPubliclyEligible(v)) return false;
    if (format === "shorts") return v.isShort;
    if (format === "normal") return !v.isShort;
    return true;
  });

  const scored = candidates
    .map((video) => {
      let score = 0;
      if (video.titleLower.includes(lowerQuery)) score += 10;
      if (video.channelName.toLowerCase().includes(lowerQuery)) score += 6;
      if (video.description.toLowerCase().includes(lowerQuery)) score += 3;
      for (const t of tokens) {
        if (video.searchTokens.includes(t)) score += 2;
      }
      return { video, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.video);
}

export async function backfillShortsClassification(): Promise<{
  totalProcessed: number;
  shortsCount: number;
  normalCount: number;
}> {
  if (!isFirebaseAdminConfigured()) {
    return { totalProcessed: 0, shortsCount: 0, normalCount: 0 };
  }

  const db = getAdminDb();
  let lastDoc: QueryDocumentSnapshot<DocumentData> | undefined;
  let totalProcessed = 0;
  let shortsCount = 0;
  let normalCount = 0;

  while (true) {
    let query: Query<DocumentData> = db
      .collection(VIDEOS_COLLECTION)
      .limit(450);
    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }

    const snap = await query.get();
    if (snap.empty) break;

    const batch = db.batch();
    for (const doc of snap.docs) {
      const durationSeconds = doc.data().durationSeconds;
      const isShort = isShortDuration(
        typeof durationSeconds === "number" ? durationSeconds : undefined
      );
      if (isShort) {
        shortsCount += 1;
      } else {
        normalCount += 1;
      }
      batch.update(doc.ref, {
        isShort,
        updatedAt: FieldValue.serverTimestamp(),
      });
      totalProcessed += 1;
    }

    await batch.commit();
    if (snap.size < 450) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }

  return { totalProcessed, shortsCount, normalCount };
}
