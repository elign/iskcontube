import "server-only";
import { withPublicCache } from "@/lib/cache/revalidate-public";
import {
  getCategoryBySlug,
  listActiveCategories,
} from "@/repositories/categories/category-repository";
import {
  getChannelById,
  listActiveChannels,
} from "@/repositories/channels/channel-repository";
import { getVideosMapByIds } from "@/repositories/personal/personal-repository";
import {
  getPublishedSeriesBySlug,
  listPublishedSeries,
} from "@/repositories/series/series-repository";
import { getLibrarySettings } from "@/repositories/settings/settings-repository";
import {
  getAdjacentPublicVideos,
  getPublicVideoById,
  listPublicVideos,
  type PublicVideoQueryOptions,
  searchPublicVideos,
} from "@/repositories/videos/video-repository";
import type { Category } from "@/types/category";
import type { Channel } from "@/types/channel";
import type { PublicSeries } from "@/types/series";
import type { Video } from "@/types/video";

export const getPublicChannelThumbnails = withPublicCache(
  ["public-channel-thumbnails"],
  async (): Promise<Record<string, string>> => {
    const channels = await listActiveChannels();
    const map: Record<string, string> = {};
    for (const ch of channels) {
      if (ch.thumbnailUrl) {
        map[ch.youtubeChannelId] = ch.thumbnailUrl;
      }
    }
    return map;
  },
  120
);

export const getHomepageData = withPublicCache(
  ["public-homepage-data"],
  async (): Promise<{
    latestVideos: Video[];
    shorts: Video[];
    categories: Category[];
    channels: Channel[];
    channelThumbnails: Record<string, string>;
    featuredVideo: Video | null;
    series: PublicSeries[];
  }> => {
    const [videosRes, shortsRes, categories, channels, settings, seriesList] =
      await Promise.all([
        listPublicVideos({ format: "normal", limit: 20 }),
        listPublicVideos({ format: "shorts", limit: 6 }),
        listActiveCategories(),
        listActiveChannels(),
        getLibrarySettings(),
        listPublishedSeries(),
      ]);

    const featuredVideo = settings.featuredVideoId
      ? await getPublicVideoById(settings.featuredVideoId)
      : null;

    const channelThumbnails: Record<string, string> = {};
    for (const ch of channels) {
      if (ch.thumbnailUrl) {
        channelThumbnails[ch.youtubeChannelId] = ch.thumbnailUrl;
      }
    }

    return {
      latestVideos: videosRes.videos,
      shorts: shortsRes.videos,
      categories,
      channels: channels.slice(0, 8),
      channelThumbnails,
      featuredVideo,
      series: seriesList.slice(0, 3),
    };
  },
  120
);

export async function getPublicLatestVideos(
  options: PublicVideoQueryOptions
): Promise<{
  videos: Video[];
  nextCursor: string | null;
  channels: Channel[];
  categories: Category[];
}> {
  const [videosRes, channels, categories] = await Promise.all([
    listPublicVideos(options),
    listActiveChannels(),
    listActiveCategories(),
  ]);

  return {
    videos: videosRes.videos,
    nextCursor: videosRes.nextCursor,
    channels,
    categories,
  };
}

export const getPublicCategoriesWithCounts = withPublicCache(
  ["public-categories-list"],
  async (): Promise<Category[]> => {
    return listActiveCategories();
  },
  120
);

export async function getPublicCategoryDetail(
  slug: string,
  cursor?: string
): Promise<{
  category: Category;
  videos: Video[];
  nextCursor: string | null;
  channels: Channel[];
} | null> {
  const category = await getCategoryBySlug(slug);
  if (!category) return null;

  const [videosRes, allActiveChannels] = await Promise.all([
    listPublicVideos({ categoryId: category.id, limit: 24, cursor }),
    listActiveChannels(),
  ]);

  const channels = allActiveChannels.filter((c) =>
    c.categoryIds.includes(category.id)
  );

  return {
    category,
    videos: videosRes.videos,
    nextCursor: videosRes.nextCursor,
    channels,
  };
}

export async function getPublicChannelDetail(
  channelId: string,
  cursor?: string,
  tab: "videos" | "shorts" = "videos"
): Promise<{
  channel: Channel;
  videos: Video[];
  nextCursor: string | null;
  categories: Category[];
} | null> {
  const channel = await getChannelById(channelId);
  if (!channel || !channel.isActive) return null;

  const [videosRes, allCategories] = await Promise.all([
    listPublicVideos({
      channelId: channel.youtubeChannelId,
      format: tab === "shorts" ? "shorts" : "normal",
      limit: 24,
      cursor,
    }),
    listActiveCategories(),
  ]);

  const categories = allCategories.filter((c) =>
    channel.categoryIds.includes(c.id)
  );

  return {
    channel,
    videos: videosRes.videos,
    nextCursor: videosRes.nextCursor,
    categories,
  };
}

export async function getPublicWatchData(
  videoId: string,
  seriesSlug?: string
): Promise<{
  video: Video;
  channel: Channel | null;
  previous: Video | null;
  next: Video | null;
  moreFromChannel: Video[];
  activeSeries: {
    title: string;
    slug: string;
    videos: Video[];
  } | null;
} | null> {
  const video = await getPublicVideoById(videoId);
  if (!video) return null;

  const [channel, adjacent, channelVideos, seriesDoc] = await Promise.all([
    getChannelById(video.channelId),
    getAdjacentPublicVideos(video),
    listPublicVideos({
      channelId: video.channelId,
      format: video.isShort ? "shorts" : "normal",
      limit: 7,
    }),
    seriesSlug ? getPublishedSeriesBySlug(seriesSlug) : Promise.resolve(null),
  ]);

  // Double-check channel is active
  if (channel && !channel.isActive) return null;

  const moreFromChannel = channelVideos.videos
    .filter((v) => v.youtubeVideoId !== video.youtubeVideoId)
    .slice(0, 6);

  let previous = adjacent.previous;
  let next = adjacent.next;
  let activeSeries: { title: string; slug: string; videos: Video[] } | null =
    null;

  if (seriesDoc && seriesDoc.videoIds.includes(video.youtubeVideoId)) {
    const videosMap = await getVideosMapByIds(seriesDoc.videoIds);
    const ordered = seriesDoc.videoIds
      .map((id) => videosMap[id])
      .filter(
        (v): v is Video =>
          Boolean(v) &&
          v.channelActive === true &&
          v.moderationStatus === "visible" &&
          v.availabilityStatus === "available"
      );

    const idx = ordered.findIndex(
      (v) => v.youtubeVideoId === video.youtubeVideoId
    );
    if (idx !== -1) {
      previous = idx > 0 ? ordered[idx - 1] : null;
      next = idx < ordered.length - 1 ? ordered[idx + 1] : null;
      activeSeries = {
        title: seriesDoc.title,
        slug: seriesDoc.slug,
        videos: ordered,
      };
    }
  }

  return {
    video,
    channel,
    previous,
    next,
    moreFromChannel,
    activeSeries,
  };
}

export async function searchLibrary(
  query: string,
  format: "all" | "normal" | "shorts" = "all"
): Promise<Video[]> {
  return searchPublicVideos(query, 24, format);
}

export async function getPublicShorts(
  cursor?: string,
  limit = 12
): Promise<{ videos: Video[]; nextCursor: string | null }> {
  return listPublicVideos({ format: "shorts", limit, cursor });
}
