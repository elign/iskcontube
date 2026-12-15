import type { MetadataRoute } from "next";
import { listActiveCategories } from "@/repositories/categories/category-repository";
import { listActiveChannels } from "@/repositories/channels/channel-repository";
import { listPublishedSeries } from "@/repositories/series/series-repository";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/latest",
    "/shorts",
    "/series",
    "/categories",
    "/channels",
    "/search",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.8,
  }));

  const [channels, categories, series] = await Promise.all([
    listActiveChannels().catch(() => []),
    listActiveCategories().catch(() => []),
    listPublishedSeries().catch(() => []),
  ]);

  const channelRoutes: MetadataRoute.Sitemap = channels.map((ch) => ({
    url: `${baseUrl}/channels/${ch.youtubeChannelId}`,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/categories/${cat.slug}`,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  const seriesRoutes: MetadataRoute.Sitemap = series.map((s) => ({
    url: `${baseUrl}/series/${s.slug}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...channelRoutes,
    ...categoryRoutes,
    ...seriesRoutes,
  ];
}
