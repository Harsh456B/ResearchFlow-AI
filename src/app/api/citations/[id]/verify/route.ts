import { NextRequest, NextResponse } from "next/server";
import { lookupCrossrefDoi } from "@/lib/crossref/client";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: identity, error: identityError } = await supabase.auth.getClaims();
  if (identityError || typeof identity?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to verify a citation." }, { status: 401 });
  const { id } = await params;
  const { data: citation, error: selectError } = await supabase.from("references").select("id,title,authors,year,journal,volume,issue,pages,doi,url").eq("id", id).maybeSingle();
  if (selectError) return NextResponse.json({ error: "Could not load citation." }, { status: 500 });
  if (!citation) return NextResponse.json({ error: "Citation not found." }, { status: 404 });
  if (!citation.doi) return NextResponse.json({ error: "Add a DOI before checking metadata." }, { status: 400 });
  const result = await lookupCrossrefDoi(citation.doi, citation);
  const { data, error } = await supabase.from("references").update({ doi_check_status: result.status, doi_checked_at: new Date().toISOString() }).eq("id", id).select("id,doi_check_status,doi_checked_at").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not save DOI check status." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Citation not found." }, { status: 404 });
  return NextResponse.json({ ...result, doi_check_status: data.doi_check_status, doi_checked_at: data.doi_checked_at });
}
