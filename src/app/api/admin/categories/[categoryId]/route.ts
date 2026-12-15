import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  assignCategoryChannelsSchema,
  updateCategorySchema,
} from "@/lib/validation/category-and-video";
import {
  assignCategoryChannels,
  editCategory,
  removeCategory,
} from "@/services/category-service";

type RouteContext = { params: Promise<{ categoryId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { categoryId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (
    typeof body === "object" &&
    body !== null &&
    "channelIds" in body &&
    Object.keys(body).length === 1
  ) {
    const parsedAssign = assignCategoryChannelsSchema.safeParse(body);
    if (!parsedAssign.success) {
      return NextResponse.json(
        { error: "Invalid channelIds array." },
        { status: 400 }
      );
    }

    await assignCategoryChannels(categoryId, parsedAssign.data.channelIds);
    revalidatePublicLibrary();
    return NextResponse.json({ assigned: true });
  }

  const parsedUpdate = updateCategorySchema.safeParse(body);
  if (!parsedUpdate.success) {
    return NextResponse.json(
      { error: parsedUpdate.error.issues[0]?.message ?? "Invalid category data." },
      { status: 400 }
    );
  }

  const updated = await editCategory(categoryId, parsedUpdate.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Category not found." },
      { status: 404 }
    );
  }

  revalidatePublicLibrary();
  return NextResponse.json({ category: updated });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { categoryId } = await context.params;
  const deleted = await removeCategory(categoryId);
  if (!deleted) {
    return NextResponse.json(
      { error: "Category not found." },
      { status: 404 }
    );
  }

  revalidatePublicLibrary();
  return NextResponse.json({ deleted: true, categoryId });
}
