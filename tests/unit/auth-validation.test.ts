import { afterEach, describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "@/lib/schemas/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { manuscriptInputSchema, manuscriptListQuerySchema, manuscriptPatchSchema } from "@/lib/schemas/manuscript";
import { citationFieldsSchema, citationListQuerySchema } from "@/lib/schemas/citation";

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  else process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  if (originalKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalKey;
  if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
});

describe("authentication input validation", () => {
  it("normalizes valid email addresses for sign-in", () => {
    expect(signInSchema.parse({ email: "  researcher@example.invalid ", password: "safe-pass-123" })).toEqual({
      email: "researcher@example.invalid",
      password: "safe-pass-123",
    });
  });

  it("rejects malformed email addresses and short passwords", () => {
    expect(signInSchema.safeParse({ email: "not-an-email", password: "short" }).success).toBe(false);
  });

  it("requires matching registration passwords", () => {
    expect(signUpSchema.safeParse({ email: "researcher@example.invalid", name: "", password: "safe-pass-123", confirmPassword: "different" }).success).toBe(false);
  });

  it("accepts registration details and treats an empty name as absent", () => {
    const result = signUpSchema.parse({ email: "researcher@example.invalid", name: "", password: "safe-pass-123", confirmPassword: "safe-pass-123" });
    expect(result.email).toBe("researcher@example.invalid");
    expect(result.name).toBeUndefined();
  });

  it("requires a valid HTTP(S) project URL and a non-empty publishable key", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "javascript:alert(1)";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "synthetic-test-key";
    expect(getSupabasePublicConfig()).toBeNull();

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.example.test";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    expect(getSupabasePublicConfig()).toEqual({
      url: "https://project.example.test",
      publishableKey: "synthetic-test-key",
      siteUrl: "http://localhost:3000",
    });

    process.env.NEXT_PUBLIC_SITE_URL = "javascript:alert(1)";
    expect(getSupabasePublicConfig()).toBeNull();
  });
});

describe("manuscript input validation and list filters", () => {
  it("trims required titles and normalizes empty descriptions", () => {
    expect(manuscriptInputSchema.parse({ title: "  Synthetic title  ", description: "  ", status: "drafting" })).toMatchObject({ title: "Synthetic title", description: null, status: "drafting" });
  });

  it("rejects blank titles, oversized titles, and unknown statuses", () => {
    expect(manuscriptInputSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(manuscriptInputSchema.safeParse({ title: "x".repeat(301) }).success).toBe(false);
    expect(manuscriptInputSchema.safeParse({ title: "Synthetic", status: "published" }).success).toBe(false);
  });

  it("allows partial edits and supplies safe list defaults", () => {
    expect(manuscriptPatchSchema.parse({ title: "Updated synthetic title" })).toEqual({ title: "Updated synthetic title" });
    expect(manuscriptListQuerySchema.parse({})).toEqual({ search: "", status: "all", archived: "exclude", sort: "updated", direction: "desc" });
    expect(manuscriptListQuerySchema.safeParse({ sort: "owner_id" }).success).toBe(false);
  });
});

describe("citation input validation and filters", () => {
  it("requires a manuscript and title while normalizing optional citation fields", () => {
    expect(citationFieldsSchema.safeParse({ projectId: "not-a-uuid", title: "Synthetic title" }).success).toBe(false);
    expect(citationFieldsSchema.parse({ projectId: "10000000-0000-4000-8000-000000000001", title: " Synthetic title ", authors: "", journal: " " })).toMatchObject({ title: "Synthetic title", authors: "", journal: null });
  });

  it("validates year bounds and list query defaults", () => {
    const projectId = "10000000-0000-4000-8000-000000000001";
    expect(citationFieldsSchema.safeParse({ projectId, title: "Synthetic title", year: 999 }).success).toBe(false);
    expect(citationFieldsSchema.safeParse({ projectId, title: "Synthetic title", year: 10000 }).success).toBe(false);
    expect(citationListQuerySchema.parse({})).toEqual({ search: "", projectId: "all" });
    expect(citationListQuerySchema.safeParse({ projectId: "not-a-uuid" }).success).toBe(false);
  });
});
