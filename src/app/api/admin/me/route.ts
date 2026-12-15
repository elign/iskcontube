import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  return NextResponse.json({
    uid: auth.session.uid,
    email: auth.session.email,
    name: auth.session.name,
  });
}
