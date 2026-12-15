import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import { getAdminPersonalData } from "@/services/personal-service";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const data = await getAdminPersonalData(auth.session.uid);
  return NextResponse.json(data);
}
