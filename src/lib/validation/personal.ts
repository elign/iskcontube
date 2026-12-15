import { z } from "zod";

export const preferenceActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggleWatchLater"),
    videoId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("toggleFavorite"),
    videoId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("setHistoryEnabled"),
    enabled: z.boolean(),
  }),
  z.object({
    action: z.literal("recordHistory"),
    videoId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("clearHistory"),
  }),
]);

export const createPlaylistSchema = z.object({
  name: z.string().trim().min(1, "Playlist name is required.").max(100),
  description: z.string().trim().max(500).optional(),
});

export const updatePlaylistSchema = z.object({
  action: z.enum(["add", "remove"]),
  videoId: z.string().trim().min(1),
});
