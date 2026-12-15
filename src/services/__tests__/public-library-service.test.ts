import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetChannelById = vi.fn();
const mockListActiveChannels = vi.fn();
const mockGetPublicVideoById = vi.fn();
const mockListPublicVideos = vi.fn();
const mockGetAdjacentPublicVideos = vi.fn();
const mockSearchPublicVideos = vi.fn();
const mockListActiveCategories = vi.fn();
const mockGetCategoryBySlug = vi.fn();

const mockGetPublishedSeriesBySlug = vi.fn();
const mockGetVideosMapByIds = vi.fn();

vi.mock("@/repositories/channels/channel-repository", () => ({
  getChannelById: (...args: unknown[]) => mockGetChannelById(...args),
  listActiveChannels: (...args: unknown[]) => mockListActiveChannels(...args),
}));

vi.mock("@/repositories/series/series-repository", () => ({
  getPublishedSeriesBySlug: (...args: unknown[]) =>
    mockGetPublishedSeriesBySlug(...args),
  listPublishedSeries: vi.fn(),
}));

vi.mock("@/repositories/personal/personal-repository", () => ({
  getVideosMapByIds: (...args: unknown[]) => mockGetVideosMapByIds(...args),
}));

vi.mock("@/repositories/settings/settings-repository", () => ({
  getLibrarySettings: vi.fn(),
}));

vi.mock("@/repositories/categories/category-repository", () => ({
  getCategoryBySlug: (...args: unknown[]) => mockGetCategoryBySlug(...args),
  listActiveCategories: (...args: unknown[]) =>
    mockListActiveCategories(...args),
}));

vi.mock("@/repositories/videos/video-repository", () => ({
  getPublicVideoById: (...args: unknown[]) => mockGetPublicVideoById(...args),
  listPublicVideos: (...args: unknown[]) => mockListPublicVideos(...args),
  getAdjacentPublicVideos: (...args: unknown[]) =>
    mockGetAdjacentPublicVideos(...args),
  searchPublicVideos: (...args: unknown[]) => mockSearchPublicVideos(...args),
}));

import {
  getPublicChannelDetail,
  getPublicWatchData,
  searchLibrary,
} from "@/services/public-library-service";

describe("public-library-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null for disabled channels on getPublicChannelDetail", async () => {
    mockGetChannelById.mockResolvedValue({
      youtubeChannelId: "UC_disabled",
      name: "Disabled Channel",
      isActive: false,
      categoryIds: [],
    });

    const detail = await getPublicChannelDetail("UC_disabled");
    expect(detail).toBeNull();
    expect(mockListPublicVideos).not.toHaveBeenCalled();
  });

  it("returns null on getPublicWatchData if channel is disabled", async () => {
    mockGetPublicVideoById.mockResolvedValue({
      youtubeVideoId: "vid-1",
      channelId: "UC_disabled",
      channelActive: true,
      moderationStatus: "visible",
      availabilityStatus: "available",
    });
    mockGetChannelById.mockResolvedValue({
      youtubeChannelId: "UC_disabled",
      isActive: false,
    });
    mockGetAdjacentPublicVideos.mockResolvedValue({
      previous: null,
      next: null,
    });
    mockListPublicVideos.mockResolvedValue({ videos: [], nextCursor: null });

    const watch = await getPublicWatchData("vid-1");
    expect(watch).toBeNull();
  });

  it("searches strictly through searchPublicVideos", async () => {
    mockSearchPublicVideos.mockResolvedValue([]);
    await searchLibrary("gita");
    expect(mockSearchPublicVideos).toHaveBeenCalledWith("gita", 24, "all");
  });

  it("orders prev/next by series episode order when seriesSlug is provided", async () => {
    mockGetPublicVideoById.mockResolvedValue({
      youtubeVideoId: "ep2",
      channelId: "UC_1",
      channelActive: true,
      moderationStatus: "visible",
      availabilityStatus: "available",
      isShort: false,
    });
    mockGetChannelById.mockResolvedValue({
      youtubeChannelId: "UC_1",
      isActive: true,
    });
    mockGetAdjacentPublicVideos.mockResolvedValue({
      previous: null,
      next: null,
    });
    mockListPublicVideos.mockResolvedValue({ videos: [], nextCursor: null });
    mockGetPublishedSeriesBySlug.mockResolvedValue({
      id: "gita-series",
      title: "Gita Series",
      slug: "gita-series",
      videoIds: ["ep1", "ep2", "ep3"],
      isPublished: true,
    });
    mockGetVideosMapByIds.mockResolvedValue({
      ep1: {
        youtubeVideoId: "ep1",
        channelActive: true,
        moderationStatus: "visible",
        availabilityStatus: "available",
      },
      ep2: {
        youtubeVideoId: "ep2",
        channelActive: true,
        moderationStatus: "visible",
        availabilityStatus: "available",
      },
      ep3: {
        youtubeVideoId: "ep3",
        channelActive: true,
        moderationStatus: "visible",
        availabilityStatus: "available",
      },
    });

    const watch = await getPublicWatchData("ep2", "gita-series");
    expect(watch?.previous?.youtubeVideoId).toBe("ep1");
    expect(watch?.next?.youtubeVideoId).toBe("ep3");
    expect(watch?.activeSeries?.videos).toHaveLength(3);
  });
});
