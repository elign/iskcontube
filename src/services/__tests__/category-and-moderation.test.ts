import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockListAllChannels = vi.fn();
const mockUpdateChannelRecord = vi.fn();
const mockSetVideoModerationStatus = vi.fn();

vi.mock("@/repositories/channels/channel-repository", () => ({
  listAllChannels: (...args: unknown[]) => mockListAllChannels(...args),
  updateChannelRecord: (...args: unknown[]) => mockUpdateChannelRecord(...args),
}));

vi.mock("@/repositories/categories/category-repository", () => ({
  createCategoryRecord: vi.fn(),
  deleteCategoryRecord: vi.fn(),
  listActiveCategories: vi.fn(),
  listAllCategories: vi.fn(),
  reorderCategoryRecords: vi.fn(),
  updateCategoryRecord: vi.fn(),
}));

vi.mock("@/repositories/videos/video-repository", () => ({
  listAdminVideos: vi.fn(),
  setVideoModerationStatus: (...args: unknown[]) =>
    mockSetVideoModerationStatus(...args),
}));

import { assignCategoryChannels } from "@/services/category-service";
import { moderateVideo } from "@/services/moderation-service";

describe("category-service and moderation-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("assigns and unassigns categoryId only on changed channels", async () => {
    mockListAllChannels.mockResolvedValue([
      {
        youtubeChannelId: "UC_1",
        name: "Channel 1",
        description: "",
        categoryIds: ["spirituality"],
      },
      {
        youtubeChannelId: "UC_2",
        name: "Channel 2",
        description: "",
        categoryIds: [],
      },
      {
        youtubeChannelId: "UC_3",
        name: "Channel 3",
        description: "",
        categoryIds: ["spirituality", "music"],
      },
    ]);

    // Target: UC_1 (unchanged) and UC_2 (add), remove from UC_3
    await assignCategoryChannels("spirituality", ["UC_1", "UC_2"]);

    expect(mockUpdateChannelRecord).toHaveBeenCalledTimes(2);
    expect(mockUpdateChannelRecord).toHaveBeenCalledWith("UC_2", {
      name: "Channel 2",
      description: "",
      categoryIds: ["spirituality"],
    });
    expect(mockUpdateChannelRecord).toHaveBeenCalledWith("UC_3", {
      name: "Channel 3",
      description: "",
      categoryIds: ["music"],
    });
  });

  it("toggles video moderation status cleanly", async () => {
    mockSetVideoModerationStatus.mockResolvedValue({
      youtubeVideoId: "vid-1",
      moderationStatus: "hidden",
    });

    const res = await moderateVideo("vid-1", "hidden");
    expect(res?.moderationStatus).toBe("hidden");
    expect(mockSetVideoModerationStatus).toHaveBeenCalledWith(
      "vid-1",
      "hidden"
    );
  });
});
