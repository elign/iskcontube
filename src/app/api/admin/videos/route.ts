import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { getAdminVideos } from "@/services/moderation-service";
import type { AvailabilityStatus, ModerationStatus } from "@/types/video";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const channelId = searchParams.get("channelId") || undefined;
  const categoryId = searchParams.get("categoryId") || undefined;
  const moderationParam = searchParams.get("moderationStatus");
  const availabilityParam = searchParams.get("availabilityStatus");
  const formatParam = searchParams.get("format");
  const search = searchParams.get("search") || undefined;
  const cursor = searchParams.get("cursor") || undefined;
  const limitParam = Number(searchParams.get("limit") || "30");

  const moderationStatus: ModerationStatus | undefined =
    moderationParam === "visible" || moderationParam === "hidden"
      ? moderationParam
      : undefined;

  const availabilityStatus: AvailabilityStatus | undefined =
    availabilityParam === "available" ||
    availabilityParam === "unavailable" ||
    availabilityParam === "private" ||
    availabilityParam === "deleted"
      ? availabilityParam
      : undefined;

  const format: "all" | "normal" | "shorts" =
    formatParam === "normal" || formatParam === "shorts"
      ? formatParam
      : "all";

  const result = await getAdminVideos({
    channelId,
    categoryId,
    moderationStatus,
    availabilityStatus,
    format,
    search,
    cursor,
    limit: Number.isFinite(limitParam) ? limitParam : 30,
  });

  return NextResponse.json(result);
}
