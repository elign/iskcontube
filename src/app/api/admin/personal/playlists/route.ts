import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { createPlaylistSchema } from "@/lib/validation/personal";
import {
  createPersonalPlaylist,
  listPersonalPlaylists,
} from "@/services/personal-service";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const playlists = await listPersonalPlaylists(auth.session.uid);
  return NextResponse.json({ playlists });
}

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

  const parsed = createPlaylistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid playlist data." },
      { status: 400 }
    );
  }

  const playlist = await createPersonalPlaylist(auth.session.uid, parsed.data);
  return NextResponse.json({ playlist }, { status: 201 });
}
