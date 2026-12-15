import { NextRequest, NextResponse } from "next/server";
import { getPublicShorts } from "@/services/public-library-service";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor") || undefined;

  const data = await getPublicShorts(cursor, 12);
  return NextResponse.json(data);
}
