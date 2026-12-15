import "server-only";
import { z } from "zod";

const firebaseAdminEnvSchema = z.object({
  projectId: z.string().min(1),
  clientEmail: z.string().email(),
  privateKey: z.string().min(1),
});

export type FirebaseAdminEnv = z.infer<typeof firebaseAdminEnvSchema>;

export function getFirebaseAdminEnv(): FirebaseAdminEnv | null {
  const rawKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  const parsed = firebaseAdminEnvSchema.safeParse({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: rawKey ? rawKey.replace(/\\n/g, "\n") : undefined,
  });

  return parsed.success ? parsed.data : null;
}

export function getAdminAllowlist(): {
  uids: Set<string>;
  emails: Set<string>;
} {
  const uids = new Set(
    (process.env.ADMIN_UIDS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );

  const emails = new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );

  return { uids, emails };
}

export function getYouTubeApiKey(): string | null {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim();
  return secret && secret.length > 0 ? secret : null;
}
