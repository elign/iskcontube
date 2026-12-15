import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export interface LibrarySettings {
  minDurationSeconds: number;
  featuredVideoId: string | null;
}

const SETTINGS_COLLECTION = "appSettings";
const LIBRARY_DOC_ID = "library";

export async function getLibrarySettings(): Promise<LibrarySettings> {
  if (!isFirebaseAdminConfigured()) {
    return { minDurationSeconds: 0, featuredVideoId: null };
  }
  try {
    const snap = await getAdminDb()
      .collection(SETTINGS_COLLECTION)
      .doc(LIBRARY_DOC_ID)
      .get();
    const data = snap.data();
    return {
      minDurationSeconds:
        typeof data?.minDurationSeconds === "number" &&
        data.minDurationSeconds >= 0
          ? data.minDurationSeconds
          : 0,
      featuredVideoId:
        typeof data?.featuredVideoId === "string" && data.featuredVideoId
          ? data.featuredVideoId
          : null,
    };
  } catch {
    return { minDurationSeconds: 0, featuredVideoId: null };
  }
}

export async function updateLibrarySettings(
  patch: Partial<LibrarySettings>
): Promise<LibrarySettings> {
  const db = getAdminDb();
  const payload: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (patch.minDurationSeconds !== undefined) {
    payload.minDurationSeconds = Math.max(0, Math.floor(patch.minDurationSeconds));
  }
  if (patch.featuredVideoId !== undefined) {
    payload.featuredVideoId = patch.featuredVideoId || null;
  }

  await db
    .collection(SETTINGS_COLLECTION)
    .doc(LIBRARY_DOC_ID)
    .set(payload, { merge: true });

  return getLibrarySettings();
}
