import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockListActiveChannels = vi.fn();
const mockGetChannelById = vi.fn();
const mockSetChannelImportState = vi.fn();
const mockFetchUploadsPlaylistPage = vi.fn();
const mockFetchVideoDetailsBatch = vi.fn();
const mockGetExistingVideoIds = vi.fn();
const mockMarkVideosUnavailable = vi.fn();
const mockUpsertVideosBatch = vi.fn();
const mockCountChannelVideos = vi.fn();
const mockCreateSyncJob = vi.fn();
const mockGetResumableJobForChannel = vi.fn();
const mockUpdateSyncJob = vi.fn();
const mockCreateSyncLog = vi.fn();

vi.mock("@/repositories/channels/channel-repository", () => ({
  listActiveChannels: (...args: unknown[]) => mockListActiveChannels(...args),
  getChannelById: (...args: unknown[]) => mockGetChannelById(...args),
  setChannelImportState: (...args: unknown[]) =>
    mockSetChannelImportState(...args),
}));

vi.mock("@/lib/youtube/videos", () => ({
  fetchUploadsPlaylistPage: (...args: unknown[]) =>
    mockFetchUploadsPlaylistPage(...args),
  fetchVideoDetailsBatch: (...args: unknown[]) =>
    mockFetchVideoDetailsBatch(...args),
}));

vi.mock("@/repositories/videos/video-repository", () => ({
  getExistingVideoIds: (...args: unknown[]) => mockGetExistingVideoIds(...args),
  markVideosUnavailable: (...args: unknown[]) =>
    mockMarkVideosUnavailable(...args),
  upsertVideosBatch: (...args: unknown[]) => mockUpsertVideosBatch(...args),
  countChannelVideos: (...args: unknown[]) => mockCountChannelVideos(...args),
}));

vi.mock("@/repositories/sync-jobs/sync-job-repository", () => ({
  createSyncJob: (...args: unknown[]) => mockCreateSyncJob(...args),
  getResumableJobForChannel: (...args: unknown[]) =>
    mockGetResumableJobForChannel(...args),
  updateSyncJob: (...args: unknown[]) => mockUpdateSyncJob(...args),
  createSyncLog: (...args: unknown[]) => mockCreateSyncLog(...args),
}));

import { YouTubeQuotaExceededError } from "@/lib/youtube/quota";
import {
  syncAllActiveChannels,
  syncChannelIncremental,
} from "@/services/sync-service";

describe("sync-service", () => {
  const channelA = {
    youtubeChannelId: "UC_channel_a",
    name: "Channel A",
    description: "",
    channelUrl: "https://youtube.com/@a",
    uploadsPlaylistId: "UU_channel_a",
    categoryIds: [],
    isActive: true,
    importStatus: "completed" as const,
    videoCountIndexed: 10,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockCountChannelVideos.mockResolvedValue(12);
    mockGetResumableJobForChannel.mockResolvedValue(null);
  });

  it("detects new uploads, marks missing videos deleted, and stops when caught up", async () => {
    let jobState = {
      id: "sync-1",
      channelId: "UC_channel_a",
      channelName: "Channel A",
      jobType: "incremental_sync" as const,
      status: "running" as const,
      nextPageToken: null as string | null,
      pagesProcessed: 0,
      videosProcessed: 0,
      videosImported: 0,
      videosUpdated: 0,
      startedAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    mockCreateSyncJob.mockImplementation(async () => ({ ...jobState }));
    mockUpdateSyncJob.mockImplementation(async (_id, patch) => {
      jobState = { ...jobState, ...patch };
      return { ...jobState };
    });

    mockFetchUploadsPlaylistPage
      .mockResolvedValueOnce({
        videoIds: ["new1", "deleted1"],
        nextPageToken: "PAGE_2",
      })
      .mockResolvedValueOnce({
        videoIds: ["old1", "old2"],
        nextPageToken: "PAGE_3",
      });

    mockGetExistingVideoIds
      .mockResolvedValueOnce(new Set(["deleted1"]))
      .mockResolvedValueOnce(new Set(["old1", "old2"]));

    mockFetchVideoDetailsBatch
      .mockResolvedValueOnce([{ youtubeVideoId: "new1" }])
      .mockResolvedValueOnce([
        { youtubeVideoId: "old1" },
        { youtubeVideoId: "old2" },
      ]);

    mockMarkVideosUnavailable.mockResolvedValue(1);
    mockUpsertVideosBatch
      .mockResolvedValueOnce({ importedCount: 1, updatedCount: 0 })
      .mockResolvedValueOnce({ importedCount: 0, updatedCount: 2 });

    const result = await syncChannelIncremental({
      channel: channelA,
      trigger: "cron",
      maxPages: 5,
    });

    expect(result.videosAdded).toBe(1);
    expect(result.videosUpdated).toBe(2);
    expect(result.videosMarkedUnavailable).toBe(1);
    expect(mockMarkVideosUnavailable).toHaveBeenCalledWith(
      ["deleted1"],
      "deleted"
    );
    // Stopped after page 2 because all videos on page 2 already existed
    expect(mockFetchUploadsPlaylistPage).toHaveBeenCalledTimes(2);
  });

  it("stops syncAllActiveChannels gracefully on quota exhaustion", async () => {
    const channelB = {
      ...channelA,
      youtubeChannelId: "UC_channel_b",
      name: "Channel B",
      uploadsPlaylistId: "UU_channel_b",
    };

    mockListActiveChannels.mockResolvedValue([channelA, channelB]);
    mockCreateSyncJob.mockResolvedValue({
      id: "sync-2",
      channelId: "UC_channel_a",
      channelName: "Channel A",
      jobType: "incremental_sync",
      status: "running",
      nextPageToken: null,
      pagesProcessed: 0,
      videosProcessed: 0,
      videosImported: 0,
      videosUpdated: 0,
      startedAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    });
    mockUpdateSyncJob.mockImplementation(async (_id, patch) => ({
      id: "sync-2",
      channelId: "UC_channel_a",
      channelName: "Channel A",
      jobType: "incremental_sync",
      status: patch.status ?? "paused",
      nextPageToken: null,
      pagesProcessed: 0,
      videosProcessed: 0,
      videosImported: 0,
      videosUpdated: 0,
      startedAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      errorMessage: patch.errorMessage,
    }));

    mockFetchUploadsPlaylistPage.mockRejectedValueOnce(
      new YouTubeQuotaExceededError()
    );

    const summary = await syncAllActiveChannels({ trigger: "cron" });

    expect(summary.pausedForQuota).toBe(true);
    expect(summary.channelsProcessed).toBe(1);
    // Channel B was not attempted after quota was exhausted
    expect(mockFetchUploadsPlaylistPage).toHaveBeenCalledTimes(1);
  });
});
