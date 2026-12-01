import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./config";

export function createAdminClient() {
  const config = getSupabasePublicConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceRoleKey) throw new Error("Server-side usage controls are not configured.");
  return createClient(config.url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
