import "server-only";
import {
  getCategoryBySlug,
  listActiveCategories,
} from "@/repositories/categories/category-repository";
import {
  getChannelById,
  listActiveChannels,
} from "@/repositories/channels/channel-repository";
import { listPublishedSeries } from "@/repositories/series/series-repository";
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

export async function getHomepageData(): Promise<{
  latestVideos: Video[];
  categories: Category[];
  channels: Channel[];
  featuredVideo: Video | null;
  series: PublicSeries[];
}> {
  const [videosRes, categories, channels, settings, seriesList] =
    await Promise.all([
      listPublicVideos({ limit: 12 }),
      listActiveCategories(),
      listActiveChannels(),
      getLibrarySettings(),
      listPublishedSeries(),
    ]);

  const featuredVideo = settings.featuredVideoId
    ? await getPublicVideoById(settings.featuredVideoId)
    : null;

  return {
    latestVideos: videosRes.videos,
    categories,
    channels: channels.slice(0, 6),
    featuredVideo,
    series: seriesList.slice(0, 3),
  };
}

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

export async function getPublicCategoriesWithCounts(): Promise<Category[]> {
  return listActiveCategories();
}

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
  cursor?: string
): Promise<{
  channel: Channel;
  videos: Video[];
  nextCursor: string | null;
  categories: Category[];
} | null> {
  const channel = await getChannelById(channelId);
  if (!channel || !channel.isActive) return null;

  const [videosRes, allCategories] = await Promise.all([
    listPublicVideos({ channelId: channel.youtubeChannelId, limit: 24, cursor }),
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

export async function getPublicWatchData(videoId: string): Promise<{
  video: Video;
  channel: Channel | null;
  previous: Video | null;
  next: Video | null;
  moreFromChannel: Video[];
} | null> {
  const video = await getPublicVideoById(videoId);
  if (!video) return null;

  const [channel, adjacent, channelVideos] = await Promise.all([
    getChannelById(video.channelId),
    getAdjacentPublicVideos(video),
    listPublicVideos({ channelId: video.channelId, limit: 7 }),
  ]);

  // Double-check channel is active
  if (channel && !channel.isActive) return null;

  const moreFromChannel = channelVideos.videos
    .filter((v) => v.youtubeVideoId !== video.youtubeVideoId)
    .slice(0, 6);

  return {
    video,
    channel,
    previous: adjacent.previous,
    next: adjacent.next,
    moreFromChannel,
  };
}

export async function searchLibrary(query: string): Promise<Video[]> {
  return searchPublicVideos(query, 24);
}
