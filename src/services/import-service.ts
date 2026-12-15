import "server-only";
import { YouTubeQuotaExceededError } from "@/lib/youtube/quota";
import {
  fetchUploadsPlaylistPage,
  fetchVideoDetailsBatch,
} from "@/lib/youtube/videos";
import {
  getChannelById,
  setChannelImportState,
} from "@/repositories/channels/channel-repository";
import { getLibrarySettings } from "@/repositories/settings/settings-repository";
import {
  createSyncJob,
  createSyncLog,
  getResumableJobForChannel,
  getSyncJobById,
  updateSyncJob,
} from "@/repositories/sync-jobs/sync-job-repository";
import {
  countChannelVideos,
  upsertVideosBatch,
} from "@/repositories/videos/video-repository";
import type { SyncJob } from "@/types/sync";

export interface HistoricalImportStepResult {
  job: SyncJob;
  hasMore: boolean;
  pausedForQuota: boolean;
}

export async function runHistoricalImportStep(params: {
  channelId: string;
  jobId?: string;
  maxPagesPerStep?: number;
  timeBudgetMs?: number;
}): Promise<HistoricalImportStepResult> {
  const {
    channelId,
    jobId,
    maxPagesPerStep = 8,
    timeBudgetMs = 35_000,
  } = params;

  const channel = await getChannelById(channelId);
  if (!channel) {
    throw new Error("Channel not found.");
  }

  let job: SyncJob | null = null;
  if (jobId) {
    job = await getSyncJobById(jobId);
  }
  if (!job) {
    job = await getResumableJobForChannel(channelId, "historical_import");
  }
  if (!job || job.status === "completed") {
    job = await createSyncJob({
      channelId: channel.youtubeChannelId,
      channelName: channel.name,
      jobType: "historical_import",
    });
  } else {
    job = await updateSyncJob(job.id, {
      status: "running",
      errorMessage: null,
    });
  }

  await setChannelImportState(channel.youtubeChannelId, {
    importStatus: "importing",
  });

  const settings = await getLibrarySettings();
  const startedAtMs = Date.now();
  let pageToken = job.nextPageToken;
  let pagesInThisStep = 0;
  let stepQuotaUsed = 0;
  let stepImported = 0;
  let stepUpdated = 0;

  try {
    while (pagesInThisStep < maxPagesPerStep) {
      if (pagesInThisStep > 0 && Date.now() - startedAtMs >= timeBudgetMs) {
        break;
      }

      const page = await fetchUploadsPlaylistPage(
        channel.uploadsPlaylistId,
        pageToken
      );
      stepQuotaUsed += 1;

      let batchImported = 0;
      let batchUpdated = 0;

      if (page.videoIds.length > 0) {
        const details = await fetchVideoDetailsBatch(page.videoIds);
        stepQuotaUsed += Math.ceil(page.videoIds.length / 50);

        const upsertResult = await upsertVideosBatch(
          channel,
          details,
          [],
          settings.minDurationSeconds
        );
        batchImported = upsertResult.importedCount;
        batchUpdated = upsertResult.updatedCount;
        stepImported += batchImported;
        stepUpdated += batchUpdated;
      }

      pagesInThisStep += 1;
      pageToken = page.nextPageToken;

      const isDone = pageToken === null;
      job = await updateSyncJob(job.id, {
        status: isDone ? "completed" : "running",
        nextPageToken: pageToken,
        pagesProcessed: job.pagesProcessed + 1,
        videosProcessed: job.videosProcessed + page.videoIds.length,
        videosImported: job.videosImported + batchImported,
        videosUpdated: job.videosUpdated + batchUpdated,
        completedAt: isDone,
      });

      if (isDone) {
        const totalIndexed = await countChannelVideos(channel.youtubeChannelId);
        await setChannelImportState(channel.youtubeChannelId, {
          importStatus: "completed",
          videoCountIndexed: totalIndexed,
          markSynced: true,
        });

        await createSyncLog({
          jobId: job.id,
          channelId: channel.youtubeChannelId,
          trigger: "manual",
          status: "success",
          videosAdded: job.videosImported,
          videosUpdated: job.videosUpdated,
          quotaUsed: stepQuotaUsed,
          message: `Completed historical import for ${channel.name} (${totalIndexed} total indexed videos).`,
        });

        return { job, hasMore: false, pausedForQuota: false };
      }
    }

    // More pages remain; update indexed count so UI reflects progress
    const currentIndexed = await countChannelVideos(channel.youtubeChannelId);
    await setChannelImportState(channel.youtubeChannelId, {
      importStatus: "importing",
      videoCountIndexed: currentIndexed,
    });

    if (stepImported > 0 || stepUpdated > 0) {
      await createSyncLog({
        jobId: job.id,
        channelId: channel.youtubeChannelId,
        trigger: "manual",
        status: "partial",
        videosAdded: stepImported,
        videosUpdated: stepUpdated,
        quotaUsed: stepQuotaUsed,
        message: `Processed ${pagesInThisStep} page(s) for ${channel.name}; more pages remaining.`,
      });
    }

    return { job, hasMore: true, pausedForQuota: false };
  } catch (err) {
    if (err instanceof YouTubeQuotaExceededError) {
      job = await updateSyncJob(job.id, {
        status: "paused",
        errorMessage:
          "YouTube API daily quota exceeded. Resume after quota resets at midnight PT.",
      });
      await setChannelImportState(channel.youtubeChannelId, {
        importStatus: "paused",
      });
      await createSyncLog({
        jobId: job.id,
        channelId: channel.youtubeChannelId,
        trigger: "manual",
        status: "partial",
        videosAdded: stepImported,
        videosUpdated: stepUpdated,
        quotaUsed: stepQuotaUsed,
        message: `Paused due to YouTube API quota exhaustion for ${channel.name}.`,
      });
      return { job, hasMore: false, pausedForQuota: true };
    }

    const message =
      err instanceof Error ? err.message : "Historical import failed.";
    job = await updateSyncJob(job.id, {
      status: "failed",
      errorMessage: message,
    });
    await setChannelImportState(channel.youtubeChannelId, {
      importStatus: "failed",
    });
    await createSyncLog({
      jobId: job.id,
      channelId: channel.youtubeChannelId,
      trigger: "manual",
      status: "failed",
      videosAdded: stepImported,
      videosUpdated: stepUpdated,
      quotaUsed: stepQuotaUsed,
      message,
    });

    throw err;
  }
}
