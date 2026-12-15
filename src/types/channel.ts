export type ChannelImportStatus =
  | "pending"
  | "importing"
  | "completed"
  | "paused"
  | "failed";

export interface Channel {
  youtubeChannelId: string;
  name: string;
  description: string;
  thumbnailUrl?: string;
  channelUrl: string;
  uploadsPlaylistId: string;
  categoryIds: string[];
  isActive: boolean;
  importStatus: ChannelImportStatus;
  videoCountIndexed: number;
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelPreview {
  youtubeChannelId: string;
  name: string;
  description: string;
  thumbnailUrl?: string;
  channelUrl: string;
  uploadsPlaylistId: string;
  /** Live upload count from YouTube preview only (not persisted to comply with 30-day stats rule). */
  estimatedVideoCount?: number;
  alreadyExists: boolean;
}
