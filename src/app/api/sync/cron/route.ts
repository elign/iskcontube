import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { getCronSecret } from "@/lib/config/server-env";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { syncAllActiveChannels } from "@/services/sync-service";

function isValidBearerToken(
  authHeader: string | null,
  expectedSecret: string
): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  if (token.length !== expectedSecret.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expectedSecret));
}

async function handleCronSync(request: NextRequest) {
  const cronSecret = getCronSecret();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!isValidBearerToken(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const summary = await syncAllActiveChannels({ trigger: "cron" });
  revalidatePublicLibrary();
  return NextResponse.json({ ok: true, summary });
}

export async function GET(request: NextRequest) {
  return handleCronSync(request);
}

export async function POST(request: NextRequest) {
  return handleCronSync(request);
}
