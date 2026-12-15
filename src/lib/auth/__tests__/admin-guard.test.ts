import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));
vi.mock("@/lib/firebase/admin", () => ({
  isFirebaseAdminConfigured: vi.fn(() => false),
  getAdminAuth: vi.fn(),
  getAdminDb: vi.fn(),
}));

import { isAuthorizedAdmin } from "@/lib/auth/admin-guard";

describe("isAuthorizedAdmin", () => {
  const originalUids = process.env.ADMIN_UIDS;
  const originalEmails = process.env.ADMIN_EMAILS;

  afterEach(() => {
    process.env.ADMIN_UIDS = originalUids;
    process.env.ADMIN_EMAILS = originalEmails;
  });

  it("rejects empty uid", async () => {
    expect(await isAuthorizedAdmin("", "admin@example.com")).toBe(false);
  });

  it("rejects unapproved authenticated user", async () => {
    process.env.ADMIN_UIDS = "admin-uid-1";
    process.env.ADMIN_EMAILS = "admin@iskcontube.org";

    expect(
      await isAuthorizedAdmin("random-user-uid", "visitor@example.com")
    ).toBe(false);
  });

  it("accepts matching ADMIN_UIDS", async () => {
    process.env.ADMIN_UIDS = "admin-uid-1, admin-uid-2";
    process.env.ADMIN_EMAILS = "";

    expect(await isAuthorizedAdmin("admin-uid-2", null)).toBe(true);
  });

  it("accepts matching ADMIN_EMAILS case-insensitively", async () => {
    process.env.ADMIN_UIDS = "";
    process.env.ADMIN_EMAILS = "Admin@IskconTube.org";

    expect(await isAuthorizedAdmin("some-uid", "admin@iskcontube.org")).toBe(
      true
    );
  });
});
