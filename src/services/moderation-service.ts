import "server-only";
import {
  type AdminVideoFilters,
  listAdminVideos,
  setVideoModerationStatus,
} from "@/repositories/videos/video-repository";
import type { ModerationStatus, Video } from "@/types/video";

export async function getAdminVideos(
  filters: AdminVideoFilters = {}
): Promise<{ videos: Video[]; nextCursor: string | null }> {
  return listAdminVideos(filters);
}

export async function moderateVideo(
  youtubeVideoId: string,
  moderationStatus: ModerationStatus
): Promise<Video | null> {
  return setVideoModerationStatus(youtubeVideoId, moderationStatus);
}
