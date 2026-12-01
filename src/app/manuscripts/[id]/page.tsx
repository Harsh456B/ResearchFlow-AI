import Link from "next/link";
import { ManuscriptDetailActions, ManuscriptEditor } from "@/components/manuscripts";
import { Workspace } from "@/components/workspace";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!getSupabasePublicConfig()) redirect("/login?reason=unconfigured");
  const { id } = await params;
  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (claimsError || typeof userId !== "string") redirect("/login");
  const { data, error } = await supabase.from("projects").select("id,title,description,status,archived_at,created_at,updated_at").eq("id", id).eq("owner_id", userId).maybeSingle();
  if (error || !data) notFound();
  return <Workspace active="Manuscripts"><div className="section-heading"><Link href="/manuscripts" className="small-link">← All manuscripts</Link><h1>{data.title}</h1><p>View and update this manuscript record.</p></div><ManuscriptDetailActions id={data.id} archivedAt={data.archived_at} /><ManuscriptEditor id={data.id} mode="edit" /></Workspace>;
}
