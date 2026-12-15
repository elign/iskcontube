"use client";

import * as React from "react";
import { CheckCircle2, Layers, Loader2, Plus, Trash2 } from "lucide-react";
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

  async function handleSaveVideoIds(series: PublicSeries) {
    const raw = videoInputs[series.id] ?? series.videoIds.join(", ");
    const videoIds = raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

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
      setMessage(`Updated videos for "${data.series.title}".`);
    }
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
            seriesList.map((series) => (
              <div key={series.id} className="rounded-lg border p-4 space-y-3">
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

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    placeholder="Comma-separated YouTube video IDs in order"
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
                    Save Videos
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
