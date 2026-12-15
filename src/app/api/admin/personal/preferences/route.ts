import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { preferenceActionSchema } from "@/lib/validation/personal";
import {
  clearWatchHistoryEntries,
  recordWatchHistoryEntry,
  setHistoryEnabledFlag,
  togglePreferenceVideoList,
} from "@/services/personal-service";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = preferenceActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid preference action." },
      { status: 400 }
    );
  }

  const uid = auth.session.uid;
  const data = parsed.data;

  switch (data.action) {
    case "toggleWatchLater": {
      const preferences = await togglePreferenceVideoList(
        uid,
        "watchLaterIds",
        data.videoId
      );
      return NextResponse.json({ preferences });
    }
    case "toggleFavorite": {
      const preferences = await togglePreferenceVideoList(
        uid,
        "favoriteIds",
        data.videoId
      );
      return NextResponse.json({ preferences });
    }
    case "setHistoryEnabled": {
      const preferences = await setHistoryEnabledFlag(uid, data.enabled);
      return NextResponse.json({ preferences });
    }
    case "recordHistory": {
      const preferences = await recordWatchHistoryEntry(uid, data.videoId);
      return NextResponse.json({ preferences });
    }
    case "clearHistory": {
      const preferences = await clearWatchHistoryEntries(uid);
      return NextResponse.json({ preferences });
    }
  }
}
