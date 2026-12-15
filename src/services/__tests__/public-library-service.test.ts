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

vi.mock("@/repositories/channels/channel-repository", () => ({
  getChannelById: (...args: unknown[]) => mockGetChannelById(...args),
  listActiveChannels: (...args: unknown[]) => mockListActiveChannels(...args),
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
    expect(mockSearchPublicVideos).toHaveBeenCalledWith("gita", 24);
  });
});
