"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import type { LibrarySettings } from "@/repositories/settings/settings-repository";

export function LibrarySettingsForm({
  initialSettings,
}: {
  initialSettings: LibrarySettings;
}) {
  const [minDuration, setMinDuration] = React.useState(
    String(initialSettings.minDurationSeconds)
  );
  const [featuredVideoId, setFeaturedVideoId] = React.useState(
    initialSettings.featuredVideoId ?? ""
  );
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    const parsedMin = Math.max(0, Number.parseInt(minDuration || "0", 10) || 0);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minDurationSeconds: parsedMin,
          featuredVideoId: featuredVideoId.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        settings?: LibrarySettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error ?? "Failed to save settings.");
      }
      setMinDuration(String(data.settings.minDurationSeconds));
      setFeaturedVideoId(data.settings.featuredVideoId ?? "");
      setMessage("Library settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Library Automation &amp; Curation</CardTitle>
        <CardDescription>
          Configure automatic Shorts filtering on future imports and pin a
          featured video to the homepage.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="min-duration">
              Minimum Video Duration (seconds) — Shorts Filter
            </Label>
            <Input
              id="min-duration"
              type="number"
              min={0}
              max={3600}
              value={minDuration}
              onChange={(e) => setMinDuration(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Set to <code>65</code> to automatically hide newly imported Shorts
              or clips under 65 seconds. Set to <code>0</code> to import all
              durations visibly.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="featured-video">
              Pinned Homepage Video ID (optional)
            </Label>
            <Input
              id="featured-video"
              placeholder="e.g. dQw4w9WgXcQ (leave blank to clear)"
              value={featuredVideoId}
              onChange={(e) => setFeaturedVideoId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Must be an approved, visible video ID in your library.
            </p>
          </div>

          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Library Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
