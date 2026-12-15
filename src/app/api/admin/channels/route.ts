import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { approveChannelSchema } from "@/lib/validation/channel";
import {
  approveChannel,
  DuplicateChannelError,
  getAdminChannels,
} from "@/services/channel-service";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const channels = await getAdminChannels();
  return NextResponse.json({ channels });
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

  const parsed = approveChannelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid channel data." },
      { status: 400 }
    );
  }

  try {
    const channel = await approveChannel(parsed.data);
    revalidatePublicLibrary();
    return NextResponse.json({ channel }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateChannelError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    const message = err instanceof Error ? err.message : "";
    if (message.includes("ALREADY_EXISTS")) {
      return NextResponse.json(
        { error: "This channel is already in the IskconTube library." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to approve channel." },
      { status: 500 }
    );
  }
}
