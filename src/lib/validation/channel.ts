import { z } from "zod";

export const channelUrlInputSchema = z.object({
  input: z
    .string()
    .trim()
    .min(2, "Please enter a YouTube channel URL or handle.")
    .max(500, "Input is too long."),
});

export const approveChannelSchema = z.object({
  youtubeChannelId: z
    .string()
    .trim()
    .regex(/^UC[\w-]{22}$/, "Invalid canonical YouTube channel ID."),
  name: z.string().trim().min(1, "Channel name is required.").max(200),
  description: z.string().max(5000).default(""),
  thumbnailUrl: z.string().url().optional().or(z.literal("")),
  channelUrl: z.string().url("Valid channel URL is required."),
  uploadsPlaylistId: z
    .string()
    .trim()
    .min(2, "Uploads playlist ID is required."),
  categoryIds: z.array(z.string().trim().min(1)).default([]),
});

export const updateChannelSchema = z.object({
  name: z.string().trim().min(1, "Channel name is required.").max(200),
  description: z.string().max(5000).default(""),
  categoryIds: z.array(z.string().trim().min(1)).default([]),
});

export const toggleChannelSchema = z.object({
  isActive: z.boolean(),
});

export type ApproveChannelInput = z.infer<typeof approveChannelSchema>;
export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;
