import { NextResponse } from "next/server";
import { isFirebaseClientConfigured } from "@/lib/config/public-env";
import {
  getFirebaseAdminApp,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const clientConfigured = isFirebaseClientConfigured();
  const adminEnvConfigured = isFirebaseAdminConfigured();
  let adminInitialized = false;
  let adminError: string | null = null;

  if (adminEnvConfigured) {
    try {
      getFirebaseAdminApp();
      adminInitialized = true;
    } catch (err) {
      adminError =
        err instanceof Error ? err.message : "Admin initialization failed.";
    }
  }

  return NextResponse.json({
    status: "ok",
    app: "IskconTube",
    clientConfigured,
    adminEnvConfigured,
    adminInitialized,
    ...(adminError ? { adminError } : {}),
    timestamp: new Date().toISOString(),
  });
}
