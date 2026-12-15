import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  toggleChannelSchema,
  updateChannelSchema,
} from "@/lib/validation/channel";
import {
  editChannel,
  removeChannel,
  toggleChannel,
} from "@/services/channel-service";

type RouteContext = { params: Promise<{ channelId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { channelId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Handle enable/disable toggle
  if (
    typeof body === "object" &&
    body !== null &&
    "isActive" in body &&
    Object.keys(body).length === 1
  ) {
    const parsedToggle = toggleChannelSchema.safeParse(body);
    if (!parsedToggle.success) {
      return NextResponse.json(
        { error: "Invalid isActive value." },
        { status: 400 }
      );
    }

    const updated = await toggleChannel(channelId, parsedToggle.data.isActive);
    if (!updated) {
      return NextResponse.json(
        { error: "Channel not found." },
        { status: 404 }
      );
    }
    revalidatePublicLibrary();
    return NextResponse.json({ channel: updated });
  }

  // Handle metadata / category edit
  const parsedUpdate = updateChannelSchema.safeParse(body);
  if (!parsedUpdate.success) {
    return NextResponse.json(
      { error: parsedUpdate.error.issues[0]?.message ?? "Invalid update data." },
      { status: 400 }
    );
  }

  const updated = await editChannel(channelId, parsedUpdate.data);
  if (!updated) {
    return NextResponse.json({ error: "Channel not found." }, { status: 404 });
  }
  revalidatePublicLibrary();
  return NextResponse.json({ channel: updated });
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

  const { channelId } = await context.params;
  const deleted = await removeChannel(channelId);
  if (!deleted) {
    return NextResponse.json({ error: "Channel not found." }, { status: 404 });
  }

  revalidatePublicLibrary();
  return NextResponse.json({ deleted: true, channelId });
}
