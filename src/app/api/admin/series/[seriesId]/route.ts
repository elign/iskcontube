import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  deleteSeriesRecord,
  updateSeriesRecord,
} from "@/repositories/series/series-repository";

const updateSeriesSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  isPublished: z.boolean().optional(),
  videoIds: z.array(z.string().trim().min(1)).optional(),
});

type RouteContext = { params: Promise<{ seriesId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  const { seriesId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateSeriesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid series payload." },
      { status: 400 }
    );
  }

  const updated = await updateSeriesRecord(seriesId, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Series not found." }, { status: 404 });
  }

  revalidatePublicLibrary();
  return NextResponse.json({ series: updated });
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

  const { seriesId } = await context.params;
  const deleted = await deleteSeriesRecord(seriesId);
  if (!deleted) {
    return NextResponse.json({ error: "Series not found." }, { status: 404 });
  }

  revalidatePublicLibrary();
  return NextResponse.json({ deleted: true, seriesId });
}
