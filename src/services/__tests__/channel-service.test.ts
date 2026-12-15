import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockResolveYouTubeChannel = vi.fn();
const mockGetChannelById = vi.fn();
const mockCreateApprovedChannel = vi.fn();
const mockListActiveChannels = vi.fn();
const mockSetChannelActiveStatus = vi.fn();
const mockDeleteChannelAndAssociatedData = vi.fn();

vi.mock("@/lib/youtube/client", () => ({
  resolveYouTubeChannel: (...args: unknown[]) =>
    mockResolveYouTubeChannel(...args),
}));

vi.mock("@/repositories/channels/channel-repository", () => ({
  getChannelById: (...args: unknown[]) => mockGetChannelById(...args),
  createApprovedChannel: (...args: unknown[]) =>
    mockCreateApprovedChannel(...args),
  listActiveChannels: (...args: unknown[]) => mockListActiveChannels(...args),
  listAllChannels: vi.fn(),
  updateChannelRecord: vi.fn(),
  setChannelActiveStatus: (...args: unknown[]) =>
    mockSetChannelActiveStatus(...args),
  deleteChannelAndAssociatedData: (...args: unknown[]) =>
    mockDeleteChannelAndAssociatedData(...args),
}));

import {
  approveChannel,
  ChannelNotFoundError,
  DuplicateChannelError,
  getPublicChannels,
  InvalidChannelUrlError,
  previewChannelFromInput,
  toggleChannel,
} from "@/services/channel-service";

describe("channel-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid channel URLs during preview", async () => {
    await expect(
      previewChannelFromInput("https://www.youtube.com/watch?v=123")
    ).rejects.toThrow(InvalidChannelUrlError);
  });

  it("throws ChannelNotFoundError when YouTube returns no channel", async () => {
    mockResolveYouTubeChannel.mockResolvedValue(null);
    await expect(
      previewChannelFromInput("https://www.youtube.com/@nonexistent123")
    ).rejects.toThrow(ChannelNotFoundError);
  });

  it("returns preview with alreadyExists flag", async () => {
    mockResolveYouTubeChannel.mockResolvedValue({
      youtubeChannelId: "UC_x5XG1OV2P6uZZ5FSM9Ttw",
      name: "Test Channel",
      description: "Desc",
      channelUrl: "https://www.youtube.com/@test",
      uploadsPlaylistId: "UU_x5XG1OV2P6uZZ5FSM9Ttw",
      estimatedVideoCount: 42,
    });
    mockGetChannelById.mockResolvedValue(null);

    const preview = await previewChannelFromInput("https://youtube.com/@test");
    expect(preview.alreadyExists).toBe(false);
    expect(preview.youtubeChannelId).toBe("UC_x5XG1OV2P6uZZ5FSM9Ttw");
  });

  it("prevents duplicate channels on approve", async () => {
    mockGetChannelById.mockResolvedValue({
      youtubeChannelId: "UC_x5XG1OV2P6uZZ5FSM9Ttw",
      name: "Existing",
    });

    await expect(
      approveChannel({
        youtubeChannelId: "UC_x5XG1OV2P6uZZ5FSM9Ttw",
        name: "Existing",
        description: "",
        channelUrl: "https://youtube.com/@existing",
        uploadsPlaylistId: "UU_x5XG1OV2P6uZZ5FSM9Ttw",
        categoryIds: [],
      })
    ).rejects.toThrow(DuplicateChannelError);
    expect(mockCreateApprovedChannel).not.toHaveBeenCalled();
  });

  it("delegates toggleChannel and getPublicChannels properly", async () => {
    mockSetChannelActiveStatus.mockResolvedValue({
      youtubeChannelId: "UC_x5XG1OV2P6uZZ5FSM9Ttw",
      isActive: false,
    });
    const toggled = await toggleChannel("UC_x5XG1OV2P6uZZ5FSM9Ttw", false);
    expect(toggled?.isActive).toBe(false);

    mockListActiveChannels.mockResolvedValue([]);
    expect(await getPublicChannels()).toEqual([]);
    expect(mockListActiveChannels).toHaveBeenCalledTimes(1);
  });
});
