import "server-only";
import { YouTubeQuotaExceededError } from "@/lib/youtube/quota";
import {
  fetchUploadsPlaylistPage,
  fetchVideoDetailsBatch,
} from "@/lib/youtube/videos";
import {
  getChannelById,
  listActiveChannels,
  setChannelImportState,
} from "@/repositories/channels/channel-repository";
import { getLibrarySettings } from "@/repositories/settings/settings-repository";
import {
  createSyncJob,
  createSyncLog,
  getResumableJobForChannel,
  listPausedHistoricalJobs,
  updateSyncJob,
} from "@/repositories/sync-jobs/sync-job-repository";
import {
  countChannelVideos,
  getExistingVideoIds,
  markVideosUnavailable,
  upsertVideosBatch,
} from "@/repositories/videos/video-repository";
import { runHistoricalImportStep } from "@/services/import-service";
import type { Channel } from "@/types/channel";
import type { SyncJob } from "@/types/sync";

export interface ChannelSyncResult {
  channelId: string;
  channelName: string;
  job: SyncJob;
  videosAdded: number;
  videosUpdated: number;
  videosMarkedUnavailable: number;
  pausedForQuota: boolean;
  error?: string;
}

export interface AllChannelsSyncSummary {
  channelsProcessed: number;
  videosAdded: number;
  videosUpdated: number;
  videosMarkedUnavailable: number;
  pausedForQuota: boolean;
  results: ChannelSyncResult[];
}

export async function syncChannelIncremental(params: {
  channel: Channel;
  trigger: "manual" | "cron";
  maxPages?: number;
}): Promise<ChannelSyncResult> {
  const { channel, trigger, maxPages = 3 } = params;

  let job = await getResumableJobForChannel(
    channel.youtubeChannelId,
    "incremental_sync"
  );

  if (!job || job.status === "completed") {
    job = await createSyncJob({
      channelId: channel.youtubeChannelId,
      channelName: channel.name,
      jobType: "incremental_sync",
    });
  } else {
    job = await updateSyncJob(job.id, {
      status: "running",
      errorMessage: null,
    });
  }

  const settings = await getLibrarySettings();
  let pageToken = job.nextPageToken;
  let pagesProcessedInRun = 0;
  let videosAdded = 0;
  let videosUpdated = 0;
  let videosMarkedUnavailable = 0;
  let quotaUsed = 0;

  try {
    while (pagesProcessedInRun < maxPages) {
      const page = await fetchUploadsPlaylistPage(
        channel.uploadsPlaylistId,
        pageToken
      );
      quotaUsed += 1;

      if (page.videoIds.length === 0) {
        job = await updateSyncJob(job.id, {
          status: "completed",
          nextPageToken: null,
          pagesProcessed: job.pagesProcessed + 1,
          completedAt: true,
        });
        break;
      }

      const existingIds = await getExistingVideoIds(page.videoIds);
      const details = await fetchVideoDetailsBatch(page.videoIds);
      quotaUsed += Math.ceil(page.videoIds.length / 50);

      const returnedIds = new Set(details.map((d) => d.youtubeVideoId));
      const missingIds = page.videoIds.filter((id) => !returnedIds.has(id));
      if (missingIds.length > 0) {
        videosMarkedUnavailable += await markVideosUnavailable(
          missingIds,
          "deleted"
        );
      }

      const upsertResult = await upsertVideosBatch(
        channel,
        details,
        [],
        settings.minDurationSeconds
      );
      videosAdded += upsertResult.importedCount;
      videosUpdated += upsertResult.updatedCount;
      pagesProcessedInRun += 1;

      const allExisted = existingIds.size === page.videoIds.length;
      const isDone =
        page.nextPageToken === null ||
        allExisted ||
        pagesProcessedInRun >= maxPages;

      pageToken = isDone ? null : page.nextPageToken;

      job = await updateSyncJob(job.id, {
        status: isDone ? "completed" : "running",
        nextPageToken: pageToken,
        pagesProcessed: job.pagesProcessed + 1,
        videosProcessed: job.videosProcessed + page.videoIds.length,
        videosImported: job.videosImported + upsertResult.importedCount,
        videosUpdated: job.videosUpdated + upsertResult.updatedCount,
        completedAt: isDone,
      });

      if (isDone) break;
    }

    const totalIndexed = await countChannelVideos(channel.youtubeChannelId);
    await setChannelImportState(channel.youtubeChannelId, {
      importStatus:
        channel.importStatus === "pending" ? "completed" : channel.importStatus,
      videoCountIndexed: totalIndexed,
      markSynced: true,
    });

    await createSyncLog({
      jobId: job.id,
      channelId: channel.youtubeChannelId,
      trigger,
      status: "success",
      videosAdded,
      videosUpdated,
      videosMarkedUnavailable,
      quotaUsed,
      message: `Synced ${channel.name}: +${videosAdded} new, ${videosUpdated} updated.`,
    });

    return {
      channelId: channel.youtubeChannelId,
      channelName: channel.name,
      job,
      videosAdded,
      videosUpdated,
      videosMarkedUnavailable,
      pausedForQuota: false,
    };
  } catch (err) {
    if (err instanceof YouTubeQuotaExceededError) {
      job = await updateSyncJob(job.id, {
        status: "paused",
        errorMessage: "YouTube API quota exceeded during sync.",
      });
      await createSyncLog({
        jobId: job.id,
        channelId: channel.youtubeChannelId,
        trigger,
        status: "partial",
        videosAdded,
        videosUpdated,
        videosMarkedUnavailable,
        quotaUsed,
        message: `Sync paused for ${channel.name}: YouTube API quota exceeded.`,
      });
      return {
        channelId: channel.youtubeChannelId,
        channelName: channel.name,
        job,
        videosAdded,
        videosUpdated,
        videosMarkedUnavailable,
        pausedForQuota: true,
        error: err.message,
      };
    }

    const message = err instanceof Error ? err.message : "Incremental sync failed.";
    job = await updateSyncJob(job.id, {
      status: "failed",
      errorMessage: message,
    });
    await createSyncLog({
      jobId: job.id,
      channelId: channel.youtubeChannelId,
      trigger,
      status: "failed",
      videosAdded,
      videosUpdated,
      videosMarkedUnavailable,
      quotaUsed,
      message,
    });

    return {
      channelId: channel.youtubeChannelId,
      channelName: channel.name,
      job,
      videosAdded,
      videosUpdated,
      videosMarkedUnavailable,
      pausedForQuota: false,
      error: message,
    };
  }
}

export async function syncSingleChannelById(
  channelId: string,
  trigger: "manual" | "cron" = "manual"
): Promise<ChannelSyncResult> {
  const channel = await getChannelById(channelId);
  if (!channel) {
    throw new Error("Channel not found.");
  }
  if (!channel.isActive) {
    throw new Error("Cannot sync a disabled channel.");
  }
  return syncChannelIncremental({ channel, trigger });
}

export async function syncAllActiveChannels(params: {
  trigger: "manual" | "cron";
  timeBudgetMs?: number;
}): Promise<AllChannelsSyncSummary> {
  const { trigger, timeBudgetMs = 40_000 } = params;
  const activeChannels = await listActiveChannels();
  const startedAt = Date.now();

  const results: ChannelSyncResult[] = [];
  let videosAdded = 0;
  let videosUpdated = 0;
  let videosMarkedUnavailable = 0;
  let pausedForQuota = false;

  for (const channel of activeChannels) {
    if (results.length > 0 && Date.now() - startedAt >= timeBudgetMs) {
      break;
    }

    const result = await syncChannelIncremental({ channel, trigger });
    results.push(result);
    videosAdded += result.videosAdded;
    videosUpdated += result.videosUpdated;
    videosMarkedUnavailable += result.videosMarkedUnavailable;

    if (result.pausedForQuota) {
      pausedForQuota = true;
      break;
    }
  }

  // Auto-resume quota-paused historical imports on cron runs
  if (
    trigger === "cron" &&
    !pausedForQuota &&
    Date.now() - startedAt < timeBudgetMs
  ) {
    const pausedJobs =
      typeof listPausedHistoricalJobs === "function"
        ? await listPausedHistoricalJobs(2)
        : [];
    for (const pausedJob of pausedJobs) {
      if (Date.now() - startedAt >= timeBudgetMs) break;
      const step = await runHistoricalImportStep({
        channelId: pausedJob.channelId,
        jobId: pausedJob.id,
        maxPagesPerStep: 4,
        timeBudgetMs: Math.max(5_000, timeBudgetMs - (Date.now() - startedAt)),
      });
      videosAdded += step.job.videosImported;
      if (step.pausedForQuota) {
        pausedForQuota = true;
        break;
      }
    }
  }

  return {
    channelsProcessed: results.length,
    videosAdded,
    videosUpdated,
    videosMarkedUnavailable,
    pausedForQuota,
    results,
  };
}
