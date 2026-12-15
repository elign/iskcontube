import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "IskconTube",
    timestamp: new Date().toISOString(),
  });
}
