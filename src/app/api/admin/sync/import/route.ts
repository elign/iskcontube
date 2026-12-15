import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { YouTubeApiError } from "@/lib/youtube/quota";
import { runHistoricalImportStep } from "@/services/import-service";

const importBodySchema = z.object({
  channelId: z.string().trim().min(1, "channelId is required."),
  jobId: z.string().trim().optional(),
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = importBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request body." },
      { status: 400 }
    );
  }

  try {
    const result = await runHistoricalImportStep({
      channelId: parsed.data.channelId,
      jobId: parsed.data.jobId,
    });
    revalidatePublicLibrary();
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof YouTubeApiError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode >= 400 ? err.statusCode : 502 }
      );
    }
    const message =
      err instanceof Error ? err.message : "Failed to run historical import.";
    const status = message === "Channel not found." ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
