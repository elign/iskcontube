export interface WatchHistoryEntry {
  videoId: string;
  watchedAt: string;
}

export interface UserPreferences {
  uid: string;
  watchLaterIds: string[];
  favoriteIds: string[];
  historyEnabled: boolean;
  history: WatchHistoryEntry[];
  updatedAt: string;
}

export interface PersonalPlaylist {
  id: string;
  ownerUid: string;
  name: string;
  description?: string;
  videoIds: string[];
  createdAt: string;
  updatedAt: string;
}
