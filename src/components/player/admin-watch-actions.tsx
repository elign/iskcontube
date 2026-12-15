"use client";

import * as React from "react";
import { Check, Clock, Heart, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PersonalPlaylist, UserPreferences } from "@/types/personal";

interface AdminWatchActionsProps {
  videoId: string;
  initialPreferences: UserPreferences;
  initialPlaylists: PersonalPlaylist[];
}

export function AdminWatchActions({
  videoId,
  initialPreferences,
  initialPlaylists,
}: AdminWatchActionsProps) {
  const [preferences, setPreferences] =
    React.useState<UserPreferences>(initialPreferences);
  const [playlists, setPlaylists] =
    React.useState<PersonalPlaylist[]>(initialPlaylists);

  const inWatchLater = preferences.watchLaterIds.includes(videoId);
  const isFavorite = preferences.favoriteIds.includes(videoId);

  React.useEffect(() => {
    if (!initialPreferences.historyEnabled) return;
    fetch("/api/admin/personal/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recordHistory", videoId }),
    }).catch(() => undefined);
  }, [videoId, initialPreferences.historyEnabled]);

  async function toggle(action: "toggleWatchLater" | "toggleFavorite") {
    const res = await fetch("/api/admin/personal/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, videoId }),
    });
    const data = (await res.json()) as { preferences?: UserPreferences };
    if (res.ok && data.preferences) {
      setPreferences(data.preferences);
    }
  }

  async function togglePlaylist(playlist: PersonalPlaylist) {
    const exists = playlist.videoIds.includes(videoId);
    const res = await fetch(`/api/admin/personal/playlists/${playlist.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: exists ? "remove" : "add",
        videoId,
      }),
    });
    const data = (await res.json()) as { playlist?: PersonalPlaylist };
    if (res.ok && data.playlist) {
      setPlaylists((prev) =>
        prev.map((p) => (p.id === data.playlist!.id ? data.playlist! : p))
      );
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant={inWatchLater ? "default" : "outline"}
        size="sm"
        onClick={() => toggle("toggleWatchLater")}
      >
        <Clock className="mr-1.5 h-3.5 w-3.5" />
        {inWatchLater ? "Saved" : "Watch Later"}
      </Button>

      <Button
        variant={isFavorite ? "default" : "outline"}
        size="sm"
        onClick={() => toggle("toggleFavorite")}
      >
        <Heart className="mr-1.5 h-3.5 w-3.5" />
        {isFavorite ? "Favorited" : "Favorite"}
      </Button>

      {playlists.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="sm">
                <ListPlus className="mr-1.5 h-3.5 w-3.5" />
                Playlist
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            {playlists.map((pl) => {
              const inList = pl.videoIds.includes(videoId);
              return (
                <DropdownMenuItem
                  key={pl.id}
                  onClick={() => togglePlaylist(pl)}
                >
                  {inList && <Check className="mr-2 h-3.5 w-3.5" />}
                  <span>{pl.name}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
