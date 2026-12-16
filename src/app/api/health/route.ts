import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const diagnostics: Record<string, unknown> = {
    status: "ok",
    app: "IskconTube",
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  };

  try {
    const publicEnv = await import("@/lib/config/public-env");
    diagnostics.clientConfigured = publicEnv.isFirebaseClientConfigured();
  } catch (err) {
    diagnostics.publicEnvError =
      err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  }

  try {
    const adminMod = await import("@/lib/firebase/admin");
    diagnostics.adminEnvConfigured = adminMod.isFirebaseAdminConfigured();

    if (diagnostics.adminEnvConfigured) {
      adminMod.getFirebaseAdminApp();
      diagnostics.adminInitialized = true;

      const snap = await adminMod
        .getAdminDb()
        .collection("channels")
        .limit(1)
        .get();
      diagnostics.firestoreOk = true;
      diagnostics.sampleChannelsReturned = snap.size;
    } else {
      diagnostics.adminInitialized = false;
    }
  } catch (err) {
    diagnostics.status = "error";
    diagnostics.adminError =
      err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  }

  return NextResponse.json(diagnostics);
}
