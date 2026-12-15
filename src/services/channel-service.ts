import "server-only";
import { resolveYouTubeChannel } from "@/lib/youtube/client";
import { parseYouTubeChannelInput } from "@/lib/youtube/url-parser";
import type {
  ApproveChannelInput,
  UpdateChannelInput,
} from "@/lib/validation/channel";
import {
  createApprovedChannel,
  deleteChannelAndAssociatedData,
  getChannelById,
  listActiveChannels,
  listAllChannels,
  setChannelActiveStatus,
  updateChannelRecord,
} from "@/repositories/channels/channel-repository";
import type { Channel, ChannelPreview } from "@/types/channel";

export class DuplicateChannelError extends Error {
  constructor(message = "This channel is already in the IskconTube library.") {
    super(message);
    this.name = "DuplicateChannelError";
  }
}

export class ChannelNotFoundError extends Error {
  constructor(message = "YouTube channel could not be found.") {
    super(message);
    this.name = "ChannelNotFoundError";
  }
}

export class InvalidChannelUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidChannelUrlError";
  }
}

export async function previewChannelFromInput(
  rawInput: string
): Promise<ChannelPreview> {
  const parsedResult = parseYouTubeChannelInput(rawInput);
  if (!parsedResult.ok) {
    throw new InvalidChannelUrlError(parsedResult.error);
  }

  const resolved = await resolveYouTubeChannel(parsedResult.parsed);
  if (!resolved) {
    throw new ChannelNotFoundError(
      "No YouTube channel matched that URL or handle."
    );
  }

  const existing = await getChannelById(resolved.youtubeChannelId);

  return {
    youtubeChannelId: resolved.youtubeChannelId,
    name: resolved.name,
    description: resolved.description,
    thumbnailUrl: resolved.thumbnailUrl,
    channelUrl: resolved.channelUrl,
    uploadsPlaylistId: resolved.uploadsPlaylistId,
    estimatedVideoCount: resolved.estimatedVideoCount,
    alreadyExists: existing !== null,
  };
}

export async function approveChannel(
  input: ApproveChannelInput
): Promise<Channel> {
  const existing = await getChannelById(input.youtubeChannelId);
  if (existing) {
    throw new DuplicateChannelError();
  }

  return createApprovedChannel(input);
}

export async function getAdminChannels(): Promise<Channel[]> {
  return listAllChannels();
}

export async function getPublicChannels(): Promise<Channel[]> {
  return listActiveChannels();
}

export async function editChannel(
  youtubeChannelId: string,
  input: UpdateChannelInput
): Promise<Channel | null> {
  return updateChannelRecord(youtubeChannelId, input);
}

export async function toggleChannel(
  youtubeChannelId: string,
  isActive: boolean
): Promise<Channel | null> {
  return setChannelActiveStatus(youtubeChannelId, isActive);
}

export async function removeChannel(youtubeChannelId: string): Promise<boolean> {
  return deleteChannelAndAssociatedData(youtubeChannelId);
}
