import { z } from "zod";

const publicFirebaseSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().optional(),
  messagingSenderId: z.string().optional(),
  appId: z.string().min(1),
});

export type PublicFirebaseConfig = z.infer<typeof publicFirebaseSchema>;

export function getPublicFirebaseConfig(): PublicFirebaseConfig | null {
  const parsed = publicFirebaseSchema.safeParse({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || undefined,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || undefined,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  });

  return parsed.success ? parsed.data : null;
}

export function isFirebaseClientConfigured(): boolean {
  return getPublicFirebaseConfig() !== null;
}
