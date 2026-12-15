import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { moderateVideoSchema } from "@/lib/validation/category-and-video";
import { moderateVideo } from "@/services/moderation-service";

type RouteContext = { params: Promise<{ videoId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { videoId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = moderateVideoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid moderationStatus." },
      { status: 400 }
    );
  }

  const updated = await moderateVideo(videoId, parsed.data.moderationStatus);
  if (!updated) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  revalidatePublicLibrary();
  return NextResponse.json({ video: updated });
}
