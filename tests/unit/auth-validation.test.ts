import { afterEach, describe, expect, it } from "vitest";
import { signInSchema, signUpSchema } from "@/lib/schemas/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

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
