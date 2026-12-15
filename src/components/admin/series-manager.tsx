"use client";

import * as React from "react";
import { CheckCircle2, Layers, Loader2, Plus, Search, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import type { PublicSeries } from "@/types/series";
import type { Video } from "@/types/video";

export function SeriesManager({
  initialSeries,
}: {
  initialSeries: PublicSeries[];
}) {
  const [seriesList, setSeriesList] =
    React.useState<PublicSeries[]>(initialSeries);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [videoInputs, setVideoInputs] = React.useState<Record<string, string>>(
    {}
  );
  const [pickerQuery, setPickerQuery] = React.useState<Record<string, string>>(
    {}
  );
  const [pickerResults, setPickerResults] = React.useState<
    Record<string, Video[]>
  >({});
  const [searchingId, setSearchingId] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/series", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || undefined,
          isPublished: true,
        }),
      });
      const data = (await res.json()) as {
        series?: PublicSeries;
        error?: string;
      };
      if (!res.ok || !data.series) {
        throw new Error(data.error ?? "Failed to create series.");
      }
      setSeriesList((prev) => [...prev, data.series!]);
      setTitle("");
      setDescription("");
      setMessage(`Created series "${data.series.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create series.");
    } finally {
      setCreating(false);
    }
  }

  async function saveIds(series: PublicSeries, videoIds: string[]) {
    const res = await fetch(`/api/admin/series/${series.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoIds }),
    });
    const data = (await res.json()) as { series?: PublicSeries };
    if (res.ok && data.series) {
      setSeriesList((prev) =>
        prev.map((s) => (s.id === data.series!.id ? data.series! : s))
      );
      setVideoInputs((prev) => ({
        ...prev,
        [series.id]: data.series!.videoIds.join(", "),
      }));
      setMessage(`Updated videos for "${data.series.title}".`);
    }
  }

  async function handleSaveVideoIds(series: PublicSeries) {
    const raw = videoInputs[series.id] ?? series.videoIds.join(", ");
    const videoIds = raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    await saveIds(series, videoIds);
  }

  async function handleSearchVideos(seriesId: string) {
    const q = (pickerQuery[seriesId] ?? "").trim();
    if (!q) return;
    setSearchingId(seriesId);
    try {
      const res = await fetch(
        `/api/admin/videos?search=${encodeURIComponent(q)}&limit=8`
      );
      const data = (await res.json()) as { videos?: Video[] };
      if (res.ok && data.videos) {
        setPickerResults((prev) => ({ ...prev, [seriesId]: data.videos! }));
      }
    } finally {
      setSearchingId(null);
    }
  }

  async function handleAddVideoToSeries(series: PublicSeries, videoId: string) {
    if (series.videoIds.includes(videoId)) return;
    await saveIds(series, [...series.videoIds, videoId]);
  }

  async function handleTogglePublished(series: PublicSeries) {
    const res = await fetch(`/api/admin/series/${series.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !series.isPublished }),
    });
    const data = (await res.json()) as { series?: PublicSeries };
    if (res.ok && data.series) {
      setSeriesList((prev) =>
        prev.map((s) => (s.id === data.series!.id ? data.series! : s))
      );
    }
  }

  async function handleDelete(series: PublicSeries) {
    const res = await fetch(`/api/admin/series/${series.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSeriesList((prev) => prev.filter((s) => s.id !== series.id));
      setMessage(`Deleted "${series.title}".`);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {message && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5" />
            Create Public Series
          </CardTitle>
          <CardDescription>
            Curate ordered multi-video collections (e.g., Bhagavad-gita Chapter
            Series) visible to all visitors at <code>/series</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <Input
              placeholder="Series title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Textarea
              rows={2}
              placeholder="Optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" disabled={creating || !title.trim()}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Series
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5" />
            Managed Series ({seriesList.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {seriesList.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No public series created yet.
            </p>
          ) : (
            seriesList.map((series) => {
              const results = pickerResults[series.id] ?? [];
              return (
                <div key={series.id} className="rounded-[2px] border border-primary p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{series.title}</h3>
                      <Badge
                        variant={series.isPublished ? "default" : "secondary"}
                      >
                        {series.isPublished ? "Published" : "Draft"}
                      </Badge>
                      <Badge variant="outline">
                        {series.videoIds.length} videos
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTogglePublished(series)}
                      >
                        {series.isPublished ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(series)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Interactive video search picker */}
                  <div className="space-y-2 rounded-[2px] bg-muted/40 p-3">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Search indexed videos by title or channel to add..."
                        value={pickerQuery[series.id] ?? ""}
                        onChange={(e) =>
                          setPickerQuery((prev) => ({
                            ...prev,
                            [series.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearchVideos(series.id);
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={searchingId === series.id}
                        onClick={() => handleSearchVideos(series.id)}
                      >
                        {searchingId === series.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    {results.length > 0 && (
                      <div className="max-h-44 divide-y overflow-y-auto rounded-[2px] border bg-card">
                        {results.map((v) => {
                          const alreadyAdded = series.videoIds.includes(
                            v.youtubeVideoId
                          );
                          return (
                            <div
                              key={v.youtubeVideoId}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium">
                                  {v.title}
                                </p>
                                <p className="truncate text-muted-foreground">
                                  {v.channelName}
                                </p>
                              </div>
                              <Button
                                type="button"
                                size="xs"
                                variant={alreadyAdded ? "secondary" : "default"}
                                disabled={alreadyAdded}
                                onClick={() =>
                                  handleAddVideoToSeries(
                                    series,
                                    v.youtubeVideoId
                                  )
                                }
                              >
                                {alreadyAdded ? "Added" : "+ Add"}
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      placeholder="Ordered YouTube video IDs (comma-separated)"
                      value={
                        videoInputs[series.id] ?? series.videoIds.join(", ")
                      }
                      onChange={(e) =>
                        setVideoInputs((prev) => ({
                          ...prev,
                          [series.id]: e.target.value,
                        }))
                      }
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSaveVideoIds(series)}
                    >
                      Save Order
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
