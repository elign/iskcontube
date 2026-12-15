import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  createCategorySchema,
  reorderCategoriesSchema,
} from "@/lib/validation/category-and-video";
import {
  createCategory,
  getAdminCategories,
  reorderCategories,
} from "@/services/category-service";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const categories = await getAdminCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category data." },
      { status: 400 }
    );
  }

  const category = await createCategory(parsed.data);
  revalidatePublicLibrary();
  return NextResponse.json({ category }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = reorderCategoriesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid orderedIds list." },
      { status: 400 }
    );
  }

  await reorderCategories(parsed.data.orderedIds);
  revalidatePublicLibrary();
  return NextResponse.json({ reordered: true });
}
