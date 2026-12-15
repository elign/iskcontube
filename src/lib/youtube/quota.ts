import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export type YouTubeQuotaEndpoint = "channels" | "playlistItems" | "videos";

export class YouTubeQuotaExceededError extends Error {
  constructor(message = "YouTube Data API daily quota exceeded.") {
    super(message);
    this.name = "YouTubeQuotaExceededError";
  }
}

export class YouTubeApiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "YouTubeApiError";
    this.statusCode = statusCode;
  }
}

export function getPacificDateKey(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

export async function recordQuotaUsage(
  endpoint: YouTubeQuotaEndpoint,
  units = 1
): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;

  try {
    const dateKey = getPacificDateKey();
    const fieldName =
      endpoint === "channels"
        ? "channelsCalls"
        : endpoint === "playlistItems"
          ? "playlistItemsCalls"
          : "videosCalls";

    await getAdminDb()
      .collection("quotaUsage")
      .doc(dateKey)
      .set(
        {
          date: dateKey,
          unitsUsed: FieldValue.increment(units),
          [fieldName]: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  } catch {
    // Quota logging is best-effort and must not block API operations.
  }
}
