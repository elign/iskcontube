import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  syncAllActiveChannels,
  syncSingleChannelById,
} from "@/services/sync-service";

const runSyncSchema = z.object({
  channelId: z.string().trim().min(1).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      body = JSON.parse(text);
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = runSyncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request parameters." },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.channelId) {
      const result = await syncSingleChannelById(
        parsed.data.channelId,
        "manual"
      );
      revalidatePublicLibrary();
      return NextResponse.json({ ok: true, result });
    }

    const summary = await syncAllActiveChannels({ trigger: "manual" });
    revalidatePublicLibrary();
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to run synchronization.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
