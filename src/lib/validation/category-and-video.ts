import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(100),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(100),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
});

export const reorderCategoriesSchema = z.object({
  orderedIds: z.array(z.string().trim().min(1)).min(1),
});

export const assignCategoryChannelsSchema = z.object({
  channelIds: z.array(z.string().trim().min(1)),
});

export const moderateVideoSchema = z.object({
  moderationStatus: z.enum(["visible", "hidden"]),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
