export type ModerationStatus = "visible" | "hidden";

export type AvailabilityStatus =
  | "available"
  | "unavailable"
  | "private"
  | "deleted";

export interface Video {
  youtubeVideoId: string;
  channelId: string;
  channelName: string;
  channelActive: boolean;
  categoryIds: string[];
  title: string;
  titleLower: string;
  description: string;
  thumbnailUrl?: string;
  publishedAt: string;
  duration?: string;
  durationSeconds?: number;
  isShort: boolean;
  embeddable: boolean;
  moderationStatus: ModerationStatus;
  availabilityStatus: AvailabilityStatus;
  searchTokens: string[];
  lastCheckedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
