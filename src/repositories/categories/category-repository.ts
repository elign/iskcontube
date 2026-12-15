import "server-only";
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/lib/validation/category-and-video";
import type { Category } from "@/types/category";

const CATEGORIES_COLLECTION = "categories";
const CHANNELS_COLLECTION = "channels";
const VIDEOS_COLLECTION = "videos";

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export function slugifyCategoryName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapCategoryDoc(doc: QueryDocumentSnapshot<DocumentData>): Category {
  const data = doc.data();
  return {
    id: doc.id,
    name: typeof data.name === "string" ? data.name : "Untitled",
    slug: typeof data.slug === "string" ? data.slug : doc.id,
    description:
      typeof data.description === "string" ? data.description : undefined,
    order: typeof data.order === "number" ? data.order : 0,
    isActive: data.isActive !== false,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listAllCategories(): Promise<Category[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(CATEGORIES_COLLECTION)
    .orderBy("order", "asc")
    .get();
  return snap.docs.map(mapCategoryDoc);
}

export async function listActiveCategories(): Promise<Category[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection(CATEGORIES_COLLECTION)
    .where("isActive", "==", true)
    .orderBy("order", "asc")
    .get();
  return snap.docs.map(mapCategoryDoc);
}

export async function getCategoryBySlug(
  slug: string
): Promise<Category | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const snap = await getAdminDb()
    .collection(CATEGORIES_COLLECTION)
    .where("slug", "==", slug)
    .where("isActive", "==", true)
    .limit(1)
    .get();
  if (snap.empty) return null;
  return mapCategoryDoc(snap.docs[0]);
}

export async function createCategoryRecord(
  input: CreateCategoryInput
): Promise<Category> {
  const db = getAdminDb();
  const baseSlug = slugifyCategoryName(input.name) || `cat-${Date.now()}`;

  // Ensure unique slug / doc ID
  let candidateId = baseSlug;
  const existing = await db
    .collection(CATEGORIES_COLLECTION)
    .doc(candidateId)
    .get();
  if (existing.exists) {
    candidateId = `${baseSlug}-${Date.now().toString(36)}`;
  }

  const countSnap = await db.collection(CATEGORIES_COLLECTION).count().get();
  const order = countSnap.data().count;

  const docRef = db.collection(CATEGORIES_COLLECTION).doc(candidateId);
  await docRef.set({
    name: input.name,
    slug: candidateId,
    ...(input.description ? { description: input.description } : {}),
    order,
    isActive: input.isActive,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  const created = await docRef.get();
  return mapCategoryDoc(created as QueryDocumentSnapshot<DocumentData>);
}

export async function updateCategoryRecord(
  categoryId: string,
  input: UpdateCategoryInput
): Promise<Category | null> {
  const db = getAdminDb();
  const docRef = db.collection(CATEGORIES_COLLECTION).doc(categoryId);
  const existing = await docRef.get();
  if (!existing.exists) return null;

  const payload: Record<string, unknown> = {
    name: input.name,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (input.description !== undefined) {
    payload.description = input.description || FieldValue.delete();
  }
  if (input.isActive !== undefined) {
    payload.isActive = input.isActive;
  }
  if (input.order !== undefined) {
    payload.order = input.order;
  }

  await docRef.update(payload);
  const updated = await docRef.get();
  return mapCategoryDoc(updated as QueryDocumentSnapshot<DocumentData>);
}

export async function reorderCategoryRecords(
  orderedIds: string[]
): Promise<void> {
  const db = getAdminDb();
  const batch = db.batch();
  orderedIds.forEach((id, index) => {
    const ref = db.collection(CATEGORIES_COLLECTION).doc(id);
    batch.update(ref, {
      order: index,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function deleteCategoryRecord(
  categoryId: string
): Promise<boolean> {
  const db = getAdminDb();
  const docRef = db.collection(CATEGORIES_COLLECTION).doc(categoryId);
  const existing = await docRef.get();
  if (!existing.exists) return false;

  // Remove categoryId from any channels referencing it
  const channelsSnap = await db
    .collection(CHANNELS_COLLECTION)
    .where("categoryIds", "array-contains", categoryId)
    .get();

  if (!channelsSnap.empty) {
    const batch = db.batch();
    for (const doc of channelsSnap.docs) {
      batch.update(doc.ref, {
        categoryIds: FieldValue.arrayRemove(categoryId),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }

  // Remove categoryId from any videos referencing it (batched)
  while (true) {
    const videosSnap = await db
      .collection(VIDEOS_COLLECTION)
      .where("categoryIds", "array-contains", categoryId)
      .limit(450)
      .get();

    if (videosSnap.empty) break;

    const batch = db.batch();
    for (const doc of videosSnap.docs) {
      batch.update(doc.ref, {
        categoryIds: FieldValue.arrayRemove(categoryId),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
    if (videosSnap.size < 450) break;
  }

  await docRef.delete();
  return true;
}
