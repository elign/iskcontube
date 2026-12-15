import "server-only";
import { getYouTubeApiKey } from "@/lib/config/server-env";
import {
  recordQuotaUsage,
  YouTubeApiError,
  YouTubeQuotaExceededError,
} from "@/lib/youtube/quota";
import type { ParsedYouTubeChannel } from "@/lib/youtube/url-parser";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export interface ResolvedYouTubeChannel {
  youtubeChannelId: string;
  name: string;
  description: string;
  thumbnailUrl?: string;
  channelUrl: string;
  uploadsPlaylistId: string;
  estimatedVideoCount?: number;
}

interface YouTubeChannelsResponse {
  items?: Array<{
    id: string;
    snippet?: {
      title?: string;
      description?: string;
      customUrl?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
    contentDetails?: {
      relatedPlaylists?: {
        uploads?: string;
      };
    };
    statistics?: {
      videoCount?: string;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

async function fetchChannelsApi(
  params: Record<string, string>
): Promise<YouTubeChannelsResponse["items"]> {
  const apiKey = getYouTubeApiKey();
  if (!apiKey) {
    throw new YouTubeApiError(
      "YOUTUBE_API_KEY is not configured on the server.",
      503
    );
  }

  const url = new URL(`${YOUTUBE_API_BASE}/channels`);
  url.searchParams.set("part", "snippet,contentDetails,statistics");
  url.searchParams.set("key", apiKey);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const res = await fetch(url.toString(), { cache: "no-store" });
  await recordQuotaUsage("channels", 1);

  const data = (await res.json()) as YouTubeChannelsResponse;

  if (!res.ok) {
    const reason = data.error?.errors?.[0]?.reason;
    if (res.status === 403 && reason === "quotaExceeded") {
      throw new YouTubeQuotaExceededError();
    }
    throw new YouTubeApiError(
      data.error?.message ?? `YouTube API error (${res.status}).`,
      res.status
    );
  }

  return data.items ?? [];
}

async function resolveCustomUrlToChannelId(
  customName: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/c/${encodeURIComponent(customName)}`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; IskconTube/1.0)",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const metaMatch = html.match(
      /<meta\s+itemprop="channelId"\s+content="(UC[\w-]{22})"/i
    );
    if (metaMatch?.[1]) return metaMatch[1];

    const jsonMatch = html.match(/"externalId"\s*:\s*"(UC[\w-]{22})"/);
    return jsonMatch?.[1] ?? null;
  } catch {
    return null;
  }
}

export async function resolveYouTubeChannel(
  parsed: ParsedYouTubeChannel
): Promise<ResolvedYouTubeChannel | null> {
  let items: YouTubeChannelsResponse["items"] = [];

  if (parsed.type === "channelId") {
    items = await fetchChannelsApi({ id: parsed.value });
  } else if (parsed.type === "handle") {
    items = await fetchChannelsApi({ forHandle: parsed.value });
  } else if (parsed.type === "username") {
    items = await fetchChannelsApi({ forUsername: parsed.value });
  } else if (parsed.type === "custom") {
    items = await fetchChannelsApi({ forHandle: `@${parsed.value}` });
    if (!items || items.length === 0) {
      items = await fetchChannelsApi({ forUsername: parsed.value });
    }
    if (!items || items.length === 0) {
      const channelId = await resolveCustomUrlToChannelId(parsed.value);
      if (channelId) {
        items = await fetchChannelsApi({ id: channelId });
      }
    }
  }

  const item = items?.[0];
  if (!item) return null;

  const uploadsPlaylistId = item.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) {
    throw new YouTubeApiError(
      "Could not determine uploads playlist for this channel.",
      422
    );
  }

  const thumbnailUrl =
    item.snippet?.thumbnails?.high?.url ??
    item.snippet?.thumbnails?.medium?.url ??
    item.snippet?.thumbnails?.default?.url;

  const customUrl = item.snippet?.customUrl;
  const channelUrl = customUrl
    ? `https://www.youtube.com/${customUrl.startsWith("@") ? customUrl : `@${customUrl}`}`
    : `https://www.youtube.com/channel/${item.id}`;

  const rawVideoCount = item.statistics?.videoCount;
  const estimatedVideoCount =
    rawVideoCount !== undefined && /^\d+$/.test(rawVideoCount)
      ? Number(rawVideoCount)
      : undefined;

  return {
    youtubeChannelId: item.id,
    name: item.snippet?.title ?? "Untitled Channel",
    description: item.snippet?.description ?? "",
    thumbnailUrl,
    channelUrl,
    uploadsPlaylistId,
    estimatedVideoCount,
  };
}
