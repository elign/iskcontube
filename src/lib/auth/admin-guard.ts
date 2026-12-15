import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getAdminAllowlist } from "@/lib/config/server-env";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";

export const SESSION_COOKIE_NAME = "__session";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export interface AdminSession {
  uid: string;
  email: string | null;
  name: string | null;
}

export async function isAuthorizedAdmin(
  uid: string,
  email?: string | null
): Promise<boolean> {
  if (!uid) return false;

  const { uids, emails } = getAdminAllowlist();
  if (uids.has(uid)) {
    return true;
  }

  if (email && emails.has(email.toLowerCase())) {
    return true;
  }

  if (!isFirebaseAdminConfigured()) {
    return false;
  }

  try {
    const adminDoc = await getAdminDb().collection("admins").doc(uid).get();
    if (!adminDoc.exists) return false;
    const data = adminDoc.data();
    return data?.role === "admin";
  } catch {
    return false;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const decoded = await getAdminAuth().verifySessionCookie(
      sessionCookie,
      true
    );
    const authorized = await isAuthorizedAdmin(decoded.uid, decoded.email);
    if (!authorized) {
      return null;
    }

    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: typeof decoded.name === "string" ? decoded.name : null,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function requireAdminApi(): Promise<
  | { ok: true; session: AdminSession }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized: Administrator access required." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}
