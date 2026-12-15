"use client";

import * as React from "react";
import Image from "next/image";
import {
  Eye,
  EyeOff,
  Loader2,
  Pin,
  Search,
  Video as VideoIcon,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDuration } from "@/lib/utils/duration";
import type { Category } from "@/types/category";
import type { Channel } from "@/types/channel";
import type { Video } from "@/types/video";

interface VideoModerationManagerProps {
  initialVideos: Video[];
  initialCursor: string | null;
  channels: Channel[];
  categories: Category[];
}

export function VideoModerationManager({
  initialVideos,
  initialCursor,
  channels,
  categories,
}: VideoModerationManagerProps) {
  const [videos, setVideos] = React.useState<Video[]>(initialVideos);
  const [nextCursor, setNextCursor] = React.useState<string | null>(
    initialCursor
  );
  const [search, setSearch] = React.useState("");
  const [channelId, setChannelId] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [moderationStatus, setModerationStatus] = React.useState("");
  const [availabilityStatus, setAvailabilityStatus] = React.useState("");
  const [formatFilter, setFormatFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [pinningId, setPinningId] = React.useState<string | null>(null);
  const [backfilling, setBackfilling] = React.useState(false);
  const [backfillInfo, setBackfillInfo] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handlePinFeatured(video: Video) {
    setPinningId(video.youtubeVideoId);
    setError(null);
    setBackfillInfo(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featuredVideoId: video.youtubeVideoId }),
      });
      if (!res.ok) {
        throw new Error("Failed to pin video.");
      }
      setBackfillInfo(`Pinned "${video.title}" as the Featured Homepage video.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to pin video.");
    } finally {
      setPinningId(null);
    }
  }

  async function handleBackfillShorts() {
    setBackfilling(true);
    setError(null);
    setBackfillInfo(null);
    try {
      const res = await fetch("/api/admin/videos/backfill-shorts", {
        method: "POST",
      });
      const data = (await res.json()) as {
        totalProcessed?: number;
        shortsCount?: number;
        normalCount?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to classify videos.");
      }
      setBackfillInfo(
        `Classified ${data.totalProcessed ?? 0} videos: ${data.shortsCount ?? 0} Shorts (< 2m), ${data.normalCount ?? 0} normal videos.`
      );
      await fetchVideos(null, false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to classify videos."
      );
    } finally {
      setBackfilling(false);
    }
  }

  async function fetchVideos(cursor?: string | null, append = false) {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (channelId) params.set("channelId", channelId);
      if (categoryId) params.set("categoryId", categoryId);
      if (moderationStatus) params.set("moderationStatus", moderationStatus);
      if (availabilityStatus)
        params.set("availabilityStatus", availabilityStatus);
      if (formatFilter !== "all") params.set("format", formatFilter);
      if (cursor) params.set("cursor", cursor);

      const res = await fetch(`/api/admin/videos?${params.toString()}`);
      const data = (await res.json()) as {
        videos?: Video[];
        nextCursor?: string | null;
        error?: string;
      };
      if (!res.ok || !data.videos) {
        throw new Error(data.error ?? "Failed to load videos.");
      }

      setVideos((prev) => (append ? [...prev, ...data.videos!] : data.videos!));
      setNextCursor(data.nextCursor ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load videos.");
    } finally {
      setLoading(false);
    }
  }

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    fetchVideos(null, false);
  }

  async function handleToggleModeration(video: Video) {
    const nextStatus =
      video.moderationStatus === "visible" ? "hidden" : "visible";
    setTogglingId(video.youtubeVideoId);
    setError(null);

    try {
      const res = await fetch(`/api/admin/videos/${video.youtubeVideoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moderationStatus: nextStatus }),
      });
      const data = (await res.json()) as { video?: Video; error?: string };
      if (!res.ok || !data.video) {
        throw new Error(data.error ?? "Failed to update moderation status.");
      }
      setVideos((prev) =>
        prev.map((v) =>
          v.youtubeVideoId === data.video!.youtubeVideoId ? data.video! : v
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update moderation status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {backfillInfo && (
        <Alert>
          <AlertDescription>{backfillInfo}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filter Videos</CardTitle>
          <CardDescription>
            Hidden videos disappear from all public pages and remain hidden
            across future synchronizations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleFilterSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
          >
            <Input
              placeholder="Search title, channel, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              aria-label="Filter by channel"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All Channels</option>
              {channels.map((c) => (
                <option key={c.youtubeChannelId} value={c.youtubeChannelId}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">All Formats</option>
              <option value="normal">Long Videos (&ge;2m)</option>
              <option value="shorts">Shorts (&lt;2m)</option>
            </select>

            <select
              aria-label="Filter by moderation status"
              value={moderationStatus}
              onChange={(e) => setModerationStatus(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All Moderation</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by availability status"
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value)}
                className="h-9 flex-1 rounded-md border bg-background px-3 text-sm"
              >
                <option value="">All Availability</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
                <option value="private">Private</option>
                <option value="deleted">Deleted</option>
              </select>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">
            Indexed Videos ({videos.length})
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={backfilling}
            onClick={handleBackfillShorts}
          >
            {backfilling && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Classify Existing Shorts (&lt;2m)
          </Button>
        </CardHeader>
        <CardContent>
          {videos.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No videos match the current filters.
            </p>
          ) : (
            <div className="divide-y">
              {videos.map((video) => {
                const durationLabel = formatDuration(video.durationSeconds);
                const isHidden = video.moderationStatus === "hidden";

                return (
                  <div
                    key={video.youtubeVideoId}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {video.thumbnailUrl ? (
                        <Image
                          src={video.thumbnailUrl}
                          alt={video.title}
                          width={120}
                          height={68}
                          className="h-17 w-30 rounded object-cover border shrink-0"
                        />
                      ) : (
                        <div className="flex h-17 w-30 shrink-0 items-center justify-center rounded bg-muted border">
                          <VideoIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}

                      <div className="min-w-0 space-y-1">
                        <p className="font-medium leading-snug line-clamp-2">
                          {video.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {video.channelName}
                          {durationLabel ? ` · ${durationLabel}` : ""}
                          {" · "}
                          {new Date(video.publishedAt).toLocaleDateString()}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <Badge
                            variant={isHidden ? "secondary" : "default"}
                            className="capitalize"
                          >
                            {video.moderationStatus}
                          </Badge>
                          <Badge
                            variant={
                              video.availabilityStatus === "available"
                                ? "outline"
                                : "destructive"
                            }
                            className="capitalize"
                          >
                            {video.availabilityStatus}
                          </Badge>
                          {video.isShort && (
                            <Badge variant="secondary">Short (&lt;2m)</Badge>
                          )}
                          {!video.channelActive && (
                            <Badge variant="secondary">Channel Disabled</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pinningId === video.youtubeVideoId}
                        onClick={() => handlePinFeatured(video)}
                        title="Pin as Featured Homepage Video"
                      >
                        {pinningId === video.youtubeVideoId ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Pin className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Pin
                      </Button>

                      <Button
                        variant={isHidden ? "default" : "outline"}
                        size="sm"
                        disabled={togglingId === video.youtubeVideoId}
                        onClick={() => handleToggleModeration(video)}
                      >
                        {togglingId === video.youtubeVideoId ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : isHidden ? (
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        {isHidden ? "Restore" : "Hide"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {nextCursor && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="outline"
                disabled={loading}
                onClick={() => fetchVideos(nextCursor, true)}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Load More
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
