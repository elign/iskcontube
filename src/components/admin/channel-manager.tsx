"use client";

import * as React from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Pause,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  Tv,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Category } from "@/types/category";
import type { Channel, ChannelPreview } from "@/types/channel";

interface ChannelManagerProps {
  initialChannels: Channel[];
  categories: Category[];
}

export function ChannelManager({
  initialChannels,
  categories,
}: ChannelManagerProps) {
  const [channels, setChannels] = React.useState<Channel[]>(initialChannels);
  const [urlInput, setUrlInput] = React.useState("");
  const [preview, setPreview] = React.useState<ChannelPreview | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [approveLoading, setApproveLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const [editingChannel, setEditingChannel] = React.useState<Channel | null>(
    null
  );
  const [editName, setEditName] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editCategoryIds, setEditCategoryIds] = React.useState<string[]>([]);
  const [editSaving, setEditSaving] = React.useState(false);

  const [deletingChannel, setDeletingChannel] = React.useState<Channel | null>(
    null
  );
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [importingId, setImportingId] = React.useState<string | null>(null);
  const [importProgress, setImportProgress] = React.useState<string | null>(
    null
  );
  const pauseImportRef = React.useRef(false);

  async function handlePreview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setPreview(null);
    setPreviewLoading(true);

    try {
      const res = await fetch("/api/admin/channels/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: urlInput }),
      });
      const data = (await res.json()) as {
        preview?: ChannelPreview;
        error?: string;
      };
      if (!res.ok || !data.preview) {
        throw new Error(data.error ?? "Could not resolve YouTube channel.");
      }
      setPreview(data.preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to preview channel.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleApprove() {
    if (!preview) return;
    setError(null);
    setSuccessMessage(null);
    setApproveLoading(true);

    try {
      const res = await fetch("/api/admin/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          youtubeChannelId: preview.youtubeChannelId,
          name: preview.name,
          description: preview.description,
          thumbnailUrl: preview.thumbnailUrl ?? "",
          channelUrl: preview.channelUrl,
          uploadsPlaylistId: preview.uploadsPlaylistId,
          categoryIds: [],
        }),
      });
      const data = (await res.json()) as { channel?: Channel; error?: string };
      if (!res.ok || !data.channel) {
        throw new Error(data.error ?? "Failed to approve channel.");
      }
      setChannels((prev) => [data.channel!, ...prev]);
      setPreview(null);
      setUrlInput("");
      setSuccessMessage(`Approved "${data.channel.name}" and added to library.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve channel.");
    } finally {
      setApproveLoading(false);
    }
  }

  function openEditDialog(channel: Channel) {
    setEditingChannel(channel);
    setEditName(channel.name);
    setEditDescription(channel.description);
    setEditCategoryIds(channel.categoryIds);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingChannel) return;
    setEditSaving(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/admin/channels/${editingChannel.youtubeChannelId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editName,
            description: editDescription,
            categoryIds: editCategoryIds,
          }),
        }
      );
      const data = (await res.json()) as { channel?: Channel; error?: string };
      if (!res.ok || !data.channel) {
        throw new Error(data.error ?? "Failed to update channel.");
      }
      setChannels((prev) =>
        prev.map((c) =>
          c.youtubeChannelId === data.channel!.youtubeChannelId
            ? data.channel!
            : c
        )
      );
      setEditingChannel(null);
      setSuccessMessage(`Updated "${data.channel.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update channel.");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleToggleActive(channel: Channel) {
    setTogglingId(channel.youtubeChannelId);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(
        `/api/admin/channels/${channel.youtubeChannelId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !channel.isActive }),
        }
      );
      const data = (await res.json()) as { channel?: Channel; error?: string };
      if (!res.ok || !data.channel) {
        throw new Error(data.error ?? "Failed to update channel status.");
      }
      setChannels((prev) =>
        prev.map((c) =>
          c.youtubeChannelId === data.channel!.youtubeChannelId
            ? data.channel!
            : c
        )
      );
      setSuccessMessage(
        data.channel.isActive
          ? `Re-enabled "${data.channel.name}".`
          : `Disabled "${data.channel.name}". Its videos are now hidden publicly.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to toggle channel status."
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingChannel) return;
    setDeleteLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(
        `/api/admin/channels/${deletingChannel.youtubeChannelId}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { deleted?: boolean; error?: string };
      if (!res.ok || !data.deleted) {
        throw new Error(data.error ?? "Failed to remove channel.");
      }
      setChannels((prev) =>
        prev.filter(
          (c) => c.youtubeChannelId !== deletingChannel.youtubeChannelId
        )
      );
      setSuccessMessage(
        `Removed "${deletingChannel.name}" and its indexed videos.`
      );
      setDeletingChannel(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove channel.");
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleRunImport(channel: Channel) {
    setError(null);
    setSuccessMessage(null);
    setImportingId(channel.youtubeChannelId);
    pauseImportRef.current = false;
    setImportProgress(`Starting import for "${channel.name}"...`);

    let jobId: string | undefined;
    try {
      while (!pauseImportRef.current) {
        const res = await fetch("/api/admin/sync/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId: channel.youtubeChannelId,
            jobId,
          }),
        });
        const data = (await res.json()) as {
          job?: {
            id: string;
            pagesProcessed: number;
            videosProcessed: number;
            videosImported: number;
            status: string;
            errorMessage?: string;
          };
          hasMore?: boolean;
          pausedForQuota?: boolean;
          error?: string;
        };

        if (!res.ok || !data.job) {
          throw new Error(data.error ?? "Historical import failed.");
        }

        jobId = data.job.id;
        setImportProgress(
          `"${channel.name}": ${data.job.pagesProcessed} page(s), ${data.job.videosImported} new videos imported...`
        );

        setChannels((prev) =>
          prev.map((c) =>
            c.youtubeChannelId === channel.youtubeChannelId
              ? {
                  ...c,
                  importStatus: data.hasMore
                    ? "importing"
                    : data.pausedForQuota
                      ? "paused"
                      : "completed",
                  videoCountIndexed: Math.max(
                    c.videoCountIndexed,
                    data.job!.videosImported
                  ),
                }
              : c
          )
        );

        if (data.pausedForQuota) {
          setError(
            data.job.errorMessage ??
              "YouTube API quota exceeded. Import paused and can be resumed later."
          );
          break;
        }

        if (!data.hasMore) {
          setSuccessMessage(
            `Completed historical import for "${channel.name}" (${data.job.videosProcessed} videos processed, ${data.job.videosImported} new).`
          );
          break;
        }
      }

      if (pauseImportRef.current) {
        setSuccessMessage(
          `Paused import for "${channel.name}". You can resume anytime from saved progress.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Historical import failed."
      );
      setChannels((prev) =>
        prev.map((c) =>
          c.youtubeChannelId === channel.youtubeChannelId
            ? { ...c, importStatus: "failed" }
            : c
        )
      );
    } finally {
      setImportingId(null);
      setImportProgress(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {successMessage && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}
      {importProgress && (
        <Alert>
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertDescription>{importProgress}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5" />
            Add YouTube Channel
          </CardTitle>
          <CardDescription>
            Paste a YouTube channel URL (<code>youtube.com/@handle</code>,{" "}
            <code>/channel/UC...</code>, <code>/c/name</code>, or{" "}
            <code>/user/name</code>) to preview before approving.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={handlePreview}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Input
              placeholder="https://www.youtube.com/@handle"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              disabled={previewLoading}
              aria-label="YouTube channel URL"
              className="flex-1"
            />
            <Button type="submit" disabled={previewLoading || !urlInput.trim()}>
              {previewLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              Preview Channel
            </Button>
          </form>

          {preview && (
            <div className="rounded-lg border bg-muted/30 p-4 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {preview.thumbnailUrl ? (
                  <Image
                    src={preview.thumbnailUrl}
                    alt={preview.name}
                    width={72}
                    height={72}
                    className="h-18 w-18 rounded-full object-cover border shrink-0"
                  />
                ) : (
                  <div className="flex h-18 w-18 shrink-0 items-center justify-center rounded-full bg-muted border">
                    <Tv className="h-7 w-7 text-muted-foreground" />
                  </div>
                )}

                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-base">{preview.name}</h3>
                    <Badge variant="outline" className="font-mono text-xs">
                      {preview.youtubeChannelId}
                    </Badge>
                    {preview.alreadyExists && (
                      <Badge variant="secondary">Already in Library</Badge>
                    )}
                  </div>
                  {preview.estimatedVideoCount !== undefined && (
                    <p className="text-xs text-muted-foreground">
                      Estimated public uploads:{" "}
                      {preview.estimatedVideoCount.toLocaleString()}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {preview.description || "No channel description."}
                  </p>
                  <a
                    href={preview.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    {preview.channelUrl}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setPreview(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={preview.alreadyExists || approveLoading}
                  onClick={handleApprove}
                >
                  {approveLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Approve &amp; Add Channel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Managed Channels ({channels.length})
          </CardTitle>
          <CardDescription>
            Only Active channels contribute videos to the public IskconTube
            library.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {channels.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No channels approved yet. Use the form above to preview and add a
              YouTube channel.
            </p>
          ) : (
            <div className="divide-y">
              {channels.map((channel) => (
                <div
                  key={channel.youtubeChannelId}
                  className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {channel.thumbnailUrl ? (
                      <Image
                        src={channel.thumbnailUrl}
                        alt={channel.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-full object-cover border shrink-0"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted border">
                        <Tv className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium truncate">
                          {channel.name}
                        </span>
                        <Badge
                          variant={channel.isActive ? "default" : "secondary"}
                        >
                          {channel.isActive ? "Active" : "Disabled"}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          Import: {channel.importStatus}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        {channel.youtubeChannelId} &middot;{" "}
                        {channel.videoCountIndexed} videos indexed
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {importingId === channel.youtubeChannelId ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          pauseImportRef.current = true;
                        }}
                      >
                        <Pause className="mr-1.5 h-3.5 w-3.5" />
                        Pause
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={importingId !== null}
                        onClick={() => handleRunImport(channel)}
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        {channel.importStatus === "paused" ||
                        channel.importStatus === "failed" ||
                        channel.importStatus === "importing"
                          ? "Resume Import"
                          : "Import Videos"}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(channel)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={togglingId === channel.youtubeChannelId}
                      onClick={() => handleToggleActive(channel)}
                    >
                      {togglingId === channel.youtubeChannelId ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Power className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {channel.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeletingChannel(channel)}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editingChannel !== null}
        onOpenChange={(open) => !open && setEditingChannel(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Channel</DialogTitle>
            <DialogDescription>
              Update display information and category assignments.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Channel Name</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                rows={4}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Categories</Label>
              {categories.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No categories created yet. Add them in Admin &rarr; Categories.
                </p>
              ) : (
                <div className="grid max-h-40 gap-2 overflow-y-auto rounded-[2px] border border-border p-2.5 sm:grid-cols-2">
                  {categories.map((cat) => {
                    const checked = editCategoryIds.includes(cat.id);
                    return (
                      <label
                        key={cat.id}
                        className="flex items-center gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditCategoryIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== cat.id)
                                : [...prev, cat.id]
                            )
                          }
                        />
                        <span>{cat.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingChannel(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={editSaving}>
                {editSaving && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletingChannel !== null}
        onOpenChange={(open) => !open && setDeletingChannel(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Channel</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <strong>{deletingChannel?.name}</strong>? This will permanently
              delete the channel and all of its indexed videos from IskconTube.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeletingChannel(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteLoading}
              onClick={handleConfirmDelete}
            >
              {deleteLoading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Remove Channel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
