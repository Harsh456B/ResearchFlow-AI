import { redirect } from "next/navigation";
import { getSupabasePublicConfig } from "./config";
import { createClient } from "./server";

export async function requireUser() {
  if (!getSupabasePublicConfig()) redirect("/login?reason=unconfigured");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/login");
  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : "Researcher",
  };
}
