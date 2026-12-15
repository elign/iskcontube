import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getPublicFirebaseConfig } from "@/lib/config/public-env";
import { getFirebaseAdminEnv } from "@/lib/config/server-env";

describe("environment helpers", () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
  });

  it("returns null when public Firebase config is incomplete", () => {
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    expect(getPublicFirebaseConfig()).toBeNull();
  });

  it("returns parsed public Firebase config when required vars are set", () => {
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "test-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "test.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";

    expect(getPublicFirebaseConfig()).toEqual({
      apiKey: "test-key",
      authDomain: "test.firebaseapp.com",
      projectId: "test-project",
      appId: "1:123:web:abc",
      storageBucket: undefined,
      messagingSenderId: undefined,
    });
  });

  it("normalizes escaped newlines and strips surrounding quotes in FIREBASE_ADMIN_PRIVATE_KEY", () => {
    process.env.FIREBASE_ADMIN_PROJECT_ID = "test-project";
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL =
      "firebase-adminsdk@test-project.iam.gserviceaccount.com";
    process.env.FIREBASE_ADMIN_PRIVATE_KEY = '"line1\\nline2"';

    const adminEnv = getFirebaseAdminEnv();
    expect(adminEnv?.privateKey).toBe("line1\nline2");
  });
});
