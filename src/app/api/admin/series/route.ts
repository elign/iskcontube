import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { revalidatePublicLibrary } from "@/lib/cache/revalidate-public";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import {
  createSeriesRecord,
  listAllSeries,
} from "@/repositories/series/series-repository";

const createSeriesSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  description: z.string().trim().max(500).optional(),
  isPublished: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const series = await listAllSeries();
  return NextResponse.json({ series });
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

  const parsed = createSeriesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid series data." },
      { status: 400 }
    );
  }

  const series = await createSeriesRecord(parsed.data);
  revalidatePublicLibrary();
  return NextResponse.json({ series }, { status: 201 });
}
