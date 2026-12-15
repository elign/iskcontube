import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockGetChannelById = vi.fn();
const mockSetChannelImportState = vi.fn();
const mockFetchUploadsPlaylistPage = vi.fn();
const mockFetchVideoDetailsBatch = vi.fn();
const mockUpsertVideosBatch = vi.fn();
const mockCountChannelVideos = vi.fn();
const mockCreateSyncJob = vi.fn();
const mockGetSyncJobById = vi.fn();
const mockGetResumableJobForChannel = vi.fn();
const mockUpdateSyncJob = vi.fn();
const mockCreateSyncLog = vi.fn();

vi.mock("@/repositories/channels/channel-repository", () => ({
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
  upsertVideosBatch: (...args: unknown[]) => mockUpsertVideosBatch(...args),
  countChannelVideos: (...args: unknown[]) => mockCountChannelVideos(...args),
}));

vi.mock("@/repositories/sync-jobs/sync-job-repository", () => ({
  createSyncJob: (...args: unknown[]) => mockCreateSyncJob(...args),
  getSyncJobById: (...args: unknown[]) => mockGetSyncJobById(...args),
  getResumableJobForChannel: (...args: unknown[]) =>
    mockGetResumableJobForChannel(...args),
  updateSyncJob: (...args: unknown[]) => mockUpdateSyncJob(...args),
  createSyncLog: (...args: unknown[]) => mockCreateSyncLog(...args),
}));

import { YouTubeQuotaExceededError } from "@/lib/youtube/quota";
import { runHistoricalImportStep } from "@/services/import-service";

describe("runHistoricalImportStep", () => {
  const sampleChannel = {
    youtubeChannelId: "UC_test_channel",
    name: "Test Channel",
    description: "",
    channelUrl: "https://youtube.com/@test",
    uploadsPlaylistId: "UU_test_channel",
    categoryIds: [],
    isActive: true,
    importStatus: "pending",
    videoCountIndexed: 0,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetChannelById.mockResolvedValue(sampleChannel);
    mockCountChannelVideos.mockResolvedValue(4);
    mockGetSyncJobById.mockResolvedValue(null);
    mockGetResumableJobForChannel.mockResolvedValue(null);
  });

  it("imports multiple pages and completes when nextPageToken is null", async () => {
    let jobState = {
      id: "job-1",
      channelId: "UC_test_channel",
      channelName: "Test Channel",
      jobType: "historical_import" as const,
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
        videoIds: ["vid1", "vid2"],
        nextPageToken: "PAGE_2",
      })
      .mockResolvedValueOnce({
        videoIds: ["vid3", "vid4"],
        nextPageToken: null,
      });

    mockFetchVideoDetailsBatch.mockResolvedValue([
      { youtubeVideoId: "vid1" },
      { youtubeVideoId: "vid2" },
    ]);
    mockUpsertVideosBatch.mockResolvedValue({
      importedCount: 2,
      updatedCount: 0,
    });

    const result = await runHistoricalImportStep({
      channelId: "UC_test_channel",
      maxPagesPerStep: 5,
    });

    expect(result.hasMore).toBe(false);
    expect(result.pausedForQuota).toBe(false);
    expect(result.job.status).toBe("completed");
    expect(result.job.pagesProcessed).toBe(2);
    expect(result.job.videosImported).toBe(4);
    expect(mockFetchUploadsPlaylistPage).toHaveBeenNthCalledWith(
      1,
      "UU_test_channel",
      null
    );
    expect(mockFetchUploadsPlaylistPage).toHaveBeenNthCalledWith(
      2,
      "UU_test_channel",
      "PAGE_2"
    );
  });

  it("interrupts after maxPagesPerStep and resumes from saved nextPageToken", async () => {
    let jobState = {
      id: "job-2",
      channelId: "UC_test_channel",
      channelName: "Test Channel",
      jobType: "historical_import" as const,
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
    mockGetSyncJobById.mockImplementation(async () => ({ ...jobState }));
    mockUpdateSyncJob.mockImplementation(async (_id, patch) => {
      jobState = { ...jobState, ...patch };
      return { ...jobState };
    });

    mockFetchUploadsPlaylistPage
      .mockResolvedValueOnce({
        videoIds: ["vid1"],
        nextPageToken: "TOKEN_2",
      })
      .mockResolvedValueOnce({
        videoIds: ["vid2"],
        nextPageToken: null,
      });

    mockFetchVideoDetailsBatch.mockResolvedValue([{ youtubeVideoId: "vid1" }]);
    mockUpsertVideosBatch.mockResolvedValue({
      importedCount: 1,
      updatedCount: 0,
    });

    const step1 = await runHistoricalImportStep({
      channelId: "UC_test_channel",
      maxPagesPerStep: 1,
    });
    expect(step1.hasMore).toBe(true);
    expect(step1.job.nextPageToken).toBe("TOKEN_2");

    const step2 = await runHistoricalImportStep({
      channelId: "UC_test_channel",
      jobId: "job-2",
      maxPagesPerStep: 1,
    });
    expect(step2.hasMore).toBe(false);
    expect(step2.job.status).toBe("completed");
    expect(mockFetchUploadsPlaylistPage).toHaveBeenNthCalledWith(
      2,
      "UU_test_channel",
      "TOKEN_2"
    );
  });

  it("pauses gracefully on YouTubeQuotaExceededError while preserving progress", async () => {
    let jobState = {
      id: "job-3",
      channelId: "UC_test_channel",
      channelName: "Test Channel",
      jobType: "historical_import" as const,
      status: "running" as const,
      nextPageToken: "SAVED_TOKEN" as string | null,
      pagesProcessed: 1,
      videosProcessed: 50,
      videosImported: 50,
      videosUpdated: 0,
      startedAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    };

    mockGetResumableJobForChannel.mockResolvedValue({ ...jobState });
    mockUpdateSyncJob.mockImplementation(async (_id, patch) => {
      jobState = { ...jobState, ...patch };
      return { ...jobState };
    });
    mockFetchUploadsPlaylistPage.mockRejectedValueOnce(
      new YouTubeQuotaExceededError()
    );

    const result = await runHistoricalImportStep({
      channelId: "UC_test_channel",
    });

    expect(result.pausedForQuota).toBe(true);
    expect(result.hasMore).toBe(false);
    expect(result.job.status).toBe("paused");
    expect(result.job.nextPageToken).toBe("SAVED_TOKEN");
  });
});
