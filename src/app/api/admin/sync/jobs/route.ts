import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";
import {
  listSyncJobs,
  listSyncLogs,
} from "@/repositories/sync-jobs/sync-job-repository";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const [jobs, logs] = await Promise.all([listSyncJobs(50), listSyncLogs(50)]);
  return NextResponse.json({ jobs, logs });
}
