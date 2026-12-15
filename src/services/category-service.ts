import "server-only";
import {
  createCategoryRecord,
  deleteCategoryRecord,
  listActiveCategories,
  listAllCategories,
  reorderCategoryRecords,
  updateCategoryRecord,
} from "@/repositories/categories/category-repository";
import {
  listAllChannels,
  updateChannelRecord,
} from "@/repositories/channels/channel-repository";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/lib/validation/category-and-video";
import type { Category } from "@/types/category";

export async function getAdminCategories(): Promise<Category[]> {
  return listAllCategories();
}

export async function getPublicCategories(): Promise<Category[]> {
  return listActiveCategories();
}

export async function createCategory(
  input: CreateCategoryInput
): Promise<Category> {
  return createCategoryRecord(input);
}

export async function editCategory(
  categoryId: string,
  input: UpdateCategoryInput
): Promise<Category | null> {
  return updateCategoryRecord(categoryId, input);
}

export async function reorderCategories(orderedIds: string[]): Promise<void> {
  return reorderCategoryRecords(orderedIds);
}

export async function removeCategory(categoryId: string): Promise<boolean> {
  return deleteCategoryRecord(categoryId);
}

export async function assignCategoryChannels(
  categoryId: string,
  targetChannelIds: string[]
): Promise<void> {
  const targetSet = new Set(targetChannelIds);
  const allChannels = await listAllChannels();

  for (const channel of allChannels) {
    const currentlyAssigned = channel.categoryIds.includes(categoryId);
    const shouldBeAssigned = targetSet.has(channel.youtubeChannelId);

    if (currentlyAssigned === shouldBeAssigned) continue;

    const nextCategoryIds = shouldBeAssigned
      ? [...channel.categoryIds, categoryId]
      : channel.categoryIds.filter((id) => id !== categoryId);

    await updateChannelRecord(channel.youtubeChannelId, {
      name: channel.name,
      description: channel.description,
      categoryIds: nextCategoryIds,
    });
  }
}
