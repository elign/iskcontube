import "server-only";
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { slugifyCategoryName } from "@/repositories/categories/category-repository";
import type { PublicSeries } from "@/types/series";

const SERIES_COLLECTION = "publicSeries";

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function mapSeriesDoc(doc: QueryDocumentSnapshot<DocumentData>): PublicSeries {
  const data = doc.data();
  return {
    id: doc.id,
    title: typeof data.title === "string" ? data.title : "Untitled Series",
    slug: typeof data.slug === "string" ? data.slug : doc.id,
    description:
      typeof data.description === "string" ? data.description : undefined,
    videoIds: Array.isArray(data.videoIds)
      ? data.videoIds.filter((v): v is string => typeof v === "string")
      : [],
    isPublished: data.isPublished !== false,
    order: typeof data.order === "number" ? data.order : 0,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listAllSeries(): Promise<PublicSeries[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(SERIES_COLLECTION)
    .orderBy("order", "asc")
    .get();
  return snap.docs.map(mapSeriesDoc);
}

export async function listPublishedSeries(): Promise<PublicSeries[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(SERIES_COLLECTION)
    .where("isPublished", "==", true)
    .get();
  return snap.docs
    .map(mapSeriesDoc)
    .sort((a, b) => a.order - b.order);
}

export async function getPublishedSeriesBySlug(
  slug: string
): Promise<PublicSeries | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection(SERIES_COLLECTION)
    .where("slug", "==", slug)
    .where("isPublished", "==", true)
    .limit(1)
    .get();
  if (snap.empty) return null;
  return mapSeriesDoc(snap.docs[0]);
}

export async function createSeriesRecord(input: {
  title: string;
  description?: string;
  isPublished?: boolean;
}): Promise<PublicSeries> {
  const db = getAdminDb();
  const baseSlug = slugifyCategoryName(input.title) || `series-${Date.now()}`;
  let candidateId = baseSlug;
  const existing = await db.collection(SERIES_COLLECTION).doc(candidateId).get();
  if (existing.exists) {
    candidateId = `${baseSlug}-${Date.now().toString(36)}`;
  }

  const countSnap = await db.collection(SERIES_COLLECTION).count().get();
  const ref = db.collection(SERIES_COLLECTION).doc(candidateId);
  await ref.set({
    title: input.title,
    slug: candidateId,
    ...(input.description ? { description: input.description } : {}),
    videoIds: [],
    isPublished: input.isPublished !== false,
    order: countSnap.data().count,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  const created = await ref.get();
  return mapSeriesDoc(created as QueryDocumentSnapshot<DocumentData>);
}

export async function updateSeriesRecord(
  seriesId: string,
  patch: {
    title?: string;
    description?: string;
    isPublished?: boolean;
    videoIds?: string[];
  }
): Promise<PublicSeries | null> {
  const db = getAdminDb();
  const ref = db.collection(SERIES_COLLECTION).doc(seriesId);
  const existing = await ref.get();
  if (!existing.exists) return null;

  const payload: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (patch.title !== undefined) payload.title = patch.title;
  if (patch.description !== undefined) {
    payload.description = patch.description || FieldValue.delete();
  }
  if (patch.isPublished !== undefined) payload.isPublished = patch.isPublished;
  if (patch.videoIds !== undefined) payload.videoIds = patch.videoIds;

  await ref.update(payload);
  const updated = await ref.get();
  return mapSeriesDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export async function deleteSeriesRecord(seriesId: string): Promise<boolean> {
  const db = getAdminDb();
  const ref = db.collection(SERIES_COLLECTION).doc(seriesId);
  const existing = await ref.get();
  if (!existing.exists) return false;
  await ref.delete();
  return true;
}
