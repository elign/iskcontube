import "server-only";
import {
  clearWatchHistoryEntries,
  createPersonalPlaylist,
  deletePersonalPlaylist,
  getUserPreferences,
  getVideosMapByIds,
  listPersonalPlaylists,
  recordWatchHistoryEntry,
  setHistoryEnabledFlag,
  togglePreferenceVideoList,
  updatePersonalPlaylistVideo,
} from "@/repositories/personal/personal-repository";
import type { PersonalPlaylist, UserPreferences } from "@/types/personal";
import type { Video } from "@/types/video";

export async function getAdminPersonalData(uid: string): Promise<{
  preferences: UserPreferences;
  playlists: PersonalPlaylist[];
  videosById: Record<string, Video>;
}> {
  const [preferences, playlists] = await Promise.all([
    getUserPreferences(uid),
    listPersonalPlaylists(uid),
  ]);

  const allIds = [
    ...preferences.watchLaterIds,
    ...preferences.favoriteIds,
    ...preferences.history.map((h) => h.videoId),
    ...playlists.flatMap((p) => p.videoIds),
  ];

  const videosById = await getVideosMapByIds(allIds);
  return { preferences, playlists, videosById };
}

export {
  clearWatchHistoryEntries,
  createPersonalPlaylist,
  deletePersonalPlaylist,
  getUserPreferences,
  listPersonalPlaylists,
  recordWatchHistoryEntry,
  setHistoryEnabledFlag,
  togglePreferenceVideoList,
  updatePersonalPlaylistVideo,
};
