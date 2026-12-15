"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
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
import type { Channel } from "@/types/channel";

interface CategoryManagerProps {
  initialCategories: Category[];
  initialChannels: Channel[];
}

export function CategoryManager({
  initialCategories,
  initialChannels,
}: CategoryManagerProps) {
  const [categories, setCategories] =
    React.useState<Category[]>(initialCategories);
  const [channels, setChannels] = React.useState<Channel[]>(initialChannels);

  const [newName, setNewName] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  const [editing, setEditing] = React.useState<Category | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editActive, setEditActive] = React.useState(true);
  const [savingEdit, setSavingEdit] = React.useState(false);

  const [assigning, setAssigning] = React.useState<Category | null>(null);
  const [selectedChannelIds, setSelectedChannelIds] = React.useState<
    Set<string>
  >(new Set());
  const [savingAssign, setSavingAssign] = React.useState(false);

  const [deleting, setDeleting] = React.useState<Category | null>(null);
  const [deletingLoading, setDeletingLoading] = React.useState(false);

  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setCreating(true);

    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          description: newDescription || undefined,
          isActive: true,
        }),
      });
      const data = (await res.json()) as {
        category?: Category;
        error?: string;
      };
      if (!res.ok || !data.category) {
        throw new Error(data.error ?? "Failed to create category.");
      }
      setCategories((prev) => [...prev, data.category!]);
      setNewName("");
      setNewDescription("");
      setStatusMessage(`Created category "${data.category.name}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create category."
      );
    } finally {
      setCreating(false);
    }
  }

  function openEdit(category: Category) {
    setEditing(category);
    setEditName(category.name);
    setEditDescription(category.description ?? "");
    setEditActive(category.isActive);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/categories/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          description: editDescription,
          isActive: editActive,
        }),
      });
      const data = (await res.json()) as {
        category?: Category;
        error?: string;
      };
      if (!res.ok || !data.category) {
        throw new Error(data.error ?? "Failed to update category.");
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === data.category!.id ? data.category! : c))
      );
      setEditing(null);
      setStatusMessage(`Updated category "${data.category.name}".`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update category."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setCategories(reordered);

    await fetch("/api/admin/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
    });
  }

  function openAssign(category: Category) {
    setAssigning(category);
    const assigned = new Set(
      channels
        .filter((ch) => ch.categoryIds.includes(category.id))
        .map((ch) => ch.youtubeChannelId)
    );
    setSelectedChannelIds(assigned);
  }

  async function handleSaveAssign() {
    if (!assigning) return;
    setSavingAssign(true);
    setError(null);

    const ids = Array.from(selectedChannelIds);
    try {
      const res = await fetch(`/api/admin/categories/${assigning.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelIds: ids }),
      });
      if (!res.ok) {
        throw new Error("Failed to assign channels.");
      }

      setChannels((prev) =>
        prev.map((ch) => {
          const has = selectedChannelIds.has(ch.youtubeChannelId);
          const nextIds = has
            ? Array.from(new Set([...ch.categoryIds, assigning.id]))
            : ch.categoryIds.filter((id) => id !== assigning.id);
          return { ...ch, categoryIds: nextIds };
        })
      );

      setStatusMessage(`Updated channel assignments for "${assigning.name}".`);
      setAssigning(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to assign channels."
      );
    } finally {
      setSavingAssign(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setDeletingLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/categories/${deleting.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Failed to delete category.");
      }
      setCategories((prev) => prev.filter((c) => c.id !== deleting.id));
      setChannels((prev) =>
        prev.map((ch) => ({
          ...ch,
          categoryIds: ch.categoryIds.filter((id) => id !== deleting.id),
        }))
      );
      setStatusMessage(`Deleted category "${deleting.name}".`);
      setDeleting(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete category."
      );
    } finally {
      setDeletingLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {statusMessage && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5" />
            Create Category
          </CardTitle>
          <CardDescription>
            Define custom categories (e.g., Spirituality, Education, Mridanga)
            and assign approved channels to them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                placeholder="Category name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <Input
                placeholder="Optional description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={creating || !newName.trim()}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Category
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Categories ({categories.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No categories created yet.
            </p>
          ) : (
            <div className="divide-y">
              {categories.map((cat, idx) => {
                const assignedCount = channels.filter((ch) =>
                  ch.categoryIds.includes(cat.id)
                ).length;

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{cat.name}</span>
                        <Badge variant={cat.isActive ? "default" : "secondary"}>
                          {cat.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Badge variant="outline">
                          {assignedCount} channel(s)
                        </Badge>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-muted-foreground">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Move down"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMove(idx, 1)}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAssign(cat)}
                      >
                        <Tv className="mr-1.5 h-3.5 w-3.5" />
                        Assign Channels
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(cat)}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleting(cat)}
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cat-name">Name</Label>
              <Input
                id="cat-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
              />
              Active (visible publicly)
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={assigning !== null}
        onOpenChange={(open) => !open && setAssigning(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Channels to {assigning?.name}</DialogTitle>
            <DialogDescription>
              Select which approved channels belong to this category.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 overflow-y-auto space-y-2 py-2">
            {channels.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No channels available yet.
              </p>
            ) : (
              channels.map((ch) => {
                const checked = selectedChannelIds.has(ch.youtubeChannelId);
                return (
                  <label
                    key={ch.youtubeChannelId}
                    className="flex items-center gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer hover:bg-muted/40"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedChannelIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(ch.youtubeChannelId)) {
                            next.delete(ch.youtubeChannelId);
                          } else {
                            next.add(ch.youtubeChannelId);
                          }
                          return next;
                        });
                      }}
                    />
                    <span className="font-medium">{ch.name}</span>
                    {!ch.isActive && (
                      <Badge variant="secondary" className="ml-auto">
                        Disabled
                      </Badge>
                    )}
                  </label>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAssigning(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={savingAssign}
              onClick={handleSaveAssign}
            >
              {savingAssign && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Assignments
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Delete <strong>{deleting?.name}</strong>? Channels and videos will
              not be deleted, only their assignment to this category.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingLoading}
              onClick={handleConfirmDelete}
            >
              {deletingLoading && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
