import "server-only";
import { getYouTubeApiKey } from "@/lib/config/server-env";
import { parseIso8601DurationToSeconds } from "@/lib/utils/duration";
import {
  recordQuotaUsage,
  YouTubeApiError,
  YouTubeQuotaExceededError,
} from "@/lib/youtube/quota";
import type { AvailabilityStatus } from "@/types/video";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export interface PlaylistPageResult {
  videoIds: string[];
  nextPageToken: string | null;
}

export interface YouTubeVideoDetail {
  youtubeVideoId: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  publishedAt: string;
  duration?: string;
  durationSeconds?: number;
  embeddable: boolean;
  availabilityStatus: AvailabilityStatus;
}

interface PlaylistItemsApiResponse {
  nextPageToken?: string;
  items?: Array<{
    contentDetails?: {
      videoId?: string;
    };
    snippet?: {
      resourceId?: {
        videoId?: string;
      };
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

interface VideosApiResponse {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      description?: string;
      publishedAt?: string;
      thumbnails?: {
        maxres?: { url?: string };
        standard?: { url?: string };
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
    contentDetails?: {
      duration?: string;
    };
    status?: {
      privacyStatus?: string;
      embeddable?: boolean;
      uploadStatus?: string;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

function handleYouTubeError(
  status: number,
  errorBody?: {
    message?: string;
    errors?: Array<{ reason?: string }>;
  }
): never {
  const reason = errorBody?.errors?.[0]?.reason;
  if (status === 403 && reason === "quotaExceeded") {
    throw new YouTubeQuotaExceededError();
  }
  throw new YouTubeApiError(
    errorBody?.message ?? `YouTube API error (${status}).`,
    status
  );
}

export async function fetchUploadsPlaylistPage(
  uploadsPlaylistId: string,
  pageToken?: string | null
): Promise<PlaylistPageResult> {
  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    throw new YouTubeApiError(
      "YOUTUBE_API_KEY is not configured on the server.",
      503
    );
  }

  const url = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
  url.searchParams.set("part", "contentDetails,snippet");
  url.searchParams.set("playlistId", uploadsPlaylistId);
  url.searchParams.set("maxResults", "50");
  url.searchParams.set("key", apiKey);
  if (pageToken) {
    url.searchParams.set("pageToken", pageToken);
  }

  const res = await fetch(url.toString(), { cache: "no-store" });
  await recordQuotaUsage("playlistItems", 1);

  const data = (await res.json()) as PlaylistItemsApiResponse;
  if (!res.ok) {
    handleYouTubeError(res.status, data.error);
  }

  const videoIds = (data.items ?? [])
    .map(
      (item) =>
        item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId
    )
    .filter((id): id is string => typeof id === "string" && id.length > 0);

  return {
    videoIds,
    nextPageToken: data.nextPageToken ?? null,
  };
}

function mapAvailability(
  privacyStatus?: string,
  uploadStatus?: string
): AvailabilityStatus {
  if (privacyStatus === "private") return "private";
  if (
    privacyStatus === "public" &&
    uploadStatus !== "rejected" &&
    uploadStatus !== "deleted"
  ) {
    return "available";
  }
  if (uploadStatus === "deleted") return "deleted";
  return "unavailable";
}

export async function fetchVideoDetailsBatch(
  videoIds: string[]
): Promise<YouTubeVideoDetail[]> {
  if (videoIds.length === 0) return [];

  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    throw new YouTubeApiError(
      "YOUTUBE_API_KEY is not configured on the server.",
      503
    );
  }

  const results: YouTubeVideoDetail[] = [];

  // Process in chunks of 50 (YouTube Data API v3 max per videos.list call)
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const url = new URL(`${YOUTUBE_API_BASE}/videos`);
    url.searchParams.set("part", "snippet,contentDetails,status");
    url.searchParams.set("id", chunk.join(","));
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString(), { cache: "no-store" });
    await recordQuotaUsage("videos", 1);

    const data = (await res.json()) as VideosApiResponse;
    if (!res.ok) {
      handleYouTubeError(res.status, data.error);
    }

    for (const item of data.items ?? []) {
      const thumbs = item.snippet?.thumbnails;
      const thumbnailUrl =
        thumbs?.high?.url ??
        thumbs?.medium?.url ??
        thumbs?.standard?.url ??
        thumbs?.default?.url;

      const duration = item.contentDetails?.duration;
      const durationSeconds = parseIso8601DurationToSeconds(duration);
      const title = item.snippet?.title ?? "Untitled Video";

      results.push({
        youtubeVideoId: item.id,
        title,
        description: item.snippet?.description ?? "",
        thumbnailUrl,
        publishedAt:
          item.snippet?.publishedAt ?? new Date().toISOString(),
        duration,
        durationSeconds,
        embeddable: item.status?.embeddable !== false,
        availabilityStatus: mapAvailability(
          item.status?.privacyStatus,
          item.status?.uploadStatus
        ),
      });
    }
  }

  return results;
}
