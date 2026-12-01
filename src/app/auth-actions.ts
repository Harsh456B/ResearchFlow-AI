"use server";

import { redirect } from "next/navigation";
import { signInSchema, signUpSchema } from "@/lib/schemas/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = { error?: string; notice?: string };

function stringField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signIn(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: stringField(formData, "email"),
    password: stringField(formData, "password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your sign-in details." };
  if (!getSupabasePublicConfig()) return { error: "Authentication is not configured yet. Add the Supabase URL and public key to .env.local." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "We could not sign you in. Check your email and password, then try again." };
  redirect("/");
}

export async function signUp(_previous: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    name: stringField(formData, "name"),
    email: stringField(formData, "email"),
    password: stringField(formData, "password"),
    confirmPassword: stringField(formData, "confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your registration details." };
  if (!getSupabasePublicConfig()) return { error: "Authentication is not configured yet. Add the Supabase URL and public key to .env.local." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: parsed.data.name ? { full_name: parsed.data.name } : undefined,
      emailRedirectTo: new URL("/auth/callback", getSupabasePublicConfig()!.siteUrl).toString(),
    },
  });
  if (error) return { error: "We could not create the account. Check the details or try signing in." };
  if (data.session) redirect("/");
  return { notice: "Account created. Check your email to confirm the address, then sign in." };
}

export async function signOut() {
  if (getSupabasePublicConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
