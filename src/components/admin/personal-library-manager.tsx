"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  Heart,
  History,
  ListVideo,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PersonalPlaylist, UserPreferences } from "@/types/personal";
import type { Video } from "@/types/video";

interface PersonalLibraryManagerProps {
  initialPreferences: UserPreferences;
  initialPlaylists: PersonalPlaylist[];
  videosById: Record<string, Video>;
}

export function PersonalLibraryManager({
  initialPreferences,
  initialPlaylists,
  videosById,
}: PersonalLibraryManagerProps) {
  const [preferences, setPreferences] =
    React.useState<UserPreferences>(initialPreferences);
  const [playlists, setPlaylists] =
    React.useState<PersonalPlaylist[]>(initialPlaylists);
  const [playlistName, setPlaylistName] = React.useState("");
  const [playlistDesc, setPlaylistDesc] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function runPreferenceAction(payload: Record<string, unknown>) {
    setError(null);
    const res = await fetch("/api/admin/personal/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      preferences?: UserPreferences;
      error?: string;
    };
    if (!res.ok || !data.preferences) {
      setError(data.error ?? "Failed to update preferences.");
      return;
    }
    setPreferences(data.preferences);
  }

  async function handleCreatePlaylist(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/personal/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: playlistName,
          description: playlistDesc || undefined,
        }),
      });
      const data = (await res.json()) as {
        playlist?: PersonalPlaylist;
        error?: string;
      };
      if (!res.ok || !data.playlist) {
        throw new Error(data.error ?? "Failed to create playlist.");
      }
      setPlaylists((prev) => [data.playlist!, ...prev]);
      setPlaylistName("");
      setPlaylistDesc("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create playlist."
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleRemoveFromPlaylist(playlistId: string, videoId: string) {
    const res = await fetch(`/api/admin/personal/playlists/${playlistId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove", videoId }),
    });
    const data = (await res.json()) as { playlist?: PersonalPlaylist };
    if (res.ok && data.playlist) {
      setPlaylists((prev) =>
        prev.map((p) => (p.id === data.playlist!.id ? data.playlist! : p))
      );
    }
  }

  async function handleDeletePlaylist(playlistId: string) {
    const res = await fetch(`/api/admin/personal/playlists/${playlistId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    }
  }

  function renderVideoRow(videoId: string, onRemove?: () => void) {
    const video = videosById[videoId];
    return (
      <div
        key={videoId}
        className="flex items-center justify-between gap-3 py-2.5"
      >
        <div className="min-w-0">
          <Link
            href={`/watch/${videoId}`}
            className="text-sm font-medium hover:text-primary transition-colors line-clamp-1"
          >
            {video ? video.title : videoId}
          </Link>
          {video && (
            <p className="text-xs text-muted-foreground">{video.channelName}</p>
          )}
        </div>
        {onRemove && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemove}
            aria-label="Remove"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-4 w-4 text-primary" />
              Watch Later ({preferences.watchLaterIds.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {preferences.watchLaterIds.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No videos saved to Watch Later.
              </p>
            ) : (
              <div className="divide-y">
                {preferences.watchLaterIds.map((id) =>
                  renderVideoRow(id, () =>
                    runPreferenceAction({
                      action: "toggleWatchLater",
                      videoId: id,
                    })
                  )
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Heart className="h-4 w-4 text-primary" />
              Favorites ({preferences.favoriteIds.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {preferences.favoriteIds.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No favorite videos yet.
              </p>
            ) : (
              <div className="divide-y">
                {preferences.favoriteIds.map((id) =>
                  renderVideoRow(id, () =>
                    runPreferenceAction({
                      action: "toggleFavorite",
                      videoId: id,
                    })
                  )
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ListVideo className="h-4 w-4 text-primary" />
            Personal Playlists ({playlists.length})
          </CardTitle>
          <CardDescription>
            Private playlists visible only to you as administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleCreatePlaylist} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="New playlist name"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                required
              />
              <Input
                placeholder="Optional description"
                value={playlistDesc}
                onChange={(e) => setPlaylistDesc(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={creating || !playlistName.trim()}>
              {creating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Create Playlist
            </Button>
          </form>

          {playlists.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No personal playlists created yet.
            </p>
          ) : (
            <div className="space-y-4">
              {playlists.map((pl) => (
                <div key={pl.id} className="rounded-lg border p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-medium">{pl.name}</h3>
                      {pl.description && (
                        <p className="text-xs text-muted-foreground">
                          {pl.description}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeletePlaylist(pl.id)}
                      aria-label={`Delete playlist ${pl.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>

                  {pl.videoIds.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Empty playlist. Add videos from any watch page.
                    </p>
                  ) : (
                    <div className="divide-y">
                      {pl.videoIds.map((vid) =>
                        renderVideoRow(vid, () =>
                          handleRemoveFromPlaylist(pl.id, vid)
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <History className="h-4 w-4 text-primary" />
              Viewing History
            </CardTitle>
            <CardDescription>
              Private viewing history for the administrator account.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                runPreferenceAction({
                  action: "setHistoryEnabled",
                  enabled: !preferences.historyEnabled,
                })
              }
            >
              {preferences.historyEnabled
                ? "Disable History"
                : "Enable History"}
            </Button>
            {preferences.history.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => runPreferenceAction({ action: "clearHistory" })}
              >
                Clear
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!preferences.historyEnabled ? (
            <p className="text-sm text-muted-foreground">
              Viewing history is currently disabled.
            </p>
          ) : preferences.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No videos recorded yet.
            </p>
          ) : (
            <div className="divide-y">
              {preferences.history.map((entry) =>
                renderVideoRow(entry.videoId)
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
