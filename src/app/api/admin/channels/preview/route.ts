import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { channelUrlInputSchema } from "@/lib/validation/channel";
import { YouTubeApiError, YouTubeQuotaExceededError } from "@/lib/youtube/quota";
import {
  ChannelNotFoundError,
  InvalidChannelUrlError,
  previewChannelFromInput,
} from "@/services/channel-service";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = channelUrlInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid channel URL." },
      { status: 400 }
    );
  }

  try {
    const preview = await previewChannelFromInput(parsed.data.input);
    return NextResponse.json({ preview });
  } catch (err) {
    if (err instanceof InvalidChannelUrlError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof ChannelNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof YouTubeQuotaExceededError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    if (err instanceof YouTubeApiError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode >= 400 ? err.statusCode : 502 }
      );
    }
    return NextResponse.json(
      { error: "Failed to resolve YouTube channel." },
      { status: 500 }
    );
  }
}
