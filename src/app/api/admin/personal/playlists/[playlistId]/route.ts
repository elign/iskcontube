import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { updatePlaylistSchema } from "@/lib/validation/personal";
import {
  deletePersonalPlaylist,
  updatePersonalPlaylistVideo,
} from "@/services/personal-service";

type RouteContext = { params: Promise<{ playlistId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { playlistId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updatePlaylistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid playlist update payload." },
      { status: 400 }
    );
  }

  const playlist = await updatePersonalPlaylistVideo(
    auth.session.uid,
    playlistId,
    parsed.data.action,
    parsed.data.videoId
  );
  if (!playlist) {
    return NextResponse.json(
      { error: "Playlist not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ playlist });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { playlistId } = await context.params;
  const deleted = await deletePersonalPlaylist(auth.session.uid, playlistId);
  if (!deleted) {
    return NextResponse.json(
      { error: "Playlist not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true, playlistId });
}
