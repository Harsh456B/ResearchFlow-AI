import { NextRequest, NextResponse } from "next/server";
import { citationPatchSchema } from "@/lib/schemas/citation";
import { normalizeDoi } from "@/lib/crossref/client";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

async function authenticatedClient() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage citations." }, { status: 401 }) };
  return { supabase, ownerId };
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = citationPatchSchema.safeParse(body);
  if (!parsed.success || Object.keys(parsed.data).length === 0) return NextResponse.json({ error: parsed.success ? "Enter at least one field to update." : parsed.error.issues[0]?.message ?? "Check the citation details." }, { status: 400 });
  const current = await auth.supabase.from("references").select("doi,title,authors,year,journal,volume,issue,pages,url").eq("id", id).maybeSingle();
  if (current.error) return NextResponse.json({ error: "Could not load citation." }, { status: 500 });
  if (!current.data) return NextResponse.json({ error: "Citation not found." }, { status: 404 });
  const currentCitation = current.data;
  const values = parsed.data;
  const update: Record<string, unknown> = { ...values };
  if ("projectId" in values) { update.project_id = values.projectId; delete update.projectId; }
  if ("doi" in values) update.doi = values.doi ? normalizeDoi(values.doi) : null;
  const metadataKeys = ["doi", "title", "authors", "year", "journal", "volume", "issue", "pages", "url"];
  const metadataChanged = metadataKeys.some((key) => key in update && update[key] !== currentCitation[key as keyof typeof currentCitation]);
  if (metadataChanged) { update.doi_check_status = "not_checked"; update.doi_checked_at = null; }
  const { data, error } = await auth.supabase.from("references").update(update).eq("id", id).select("id,project_id,title,authors,year,journal,volume,issue,pages,doi,url,doi_check_status,doi_checked_at,created_at,updated_at").maybeSingle();
  if (error?.code === "23505") return NextResponse.json({ error: "This DOI is already saved for that manuscript." }, { status: 409 });
  if (error?.code === "42501") return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  if (error) return NextResponse.json({ error: "Could not update citation. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Citation not found." }, { status: 404 });
  return NextResponse.json({ citation: data });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const { data, error } = await auth.supabase.from("references").delete().eq("id", id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not delete citation. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Citation not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
