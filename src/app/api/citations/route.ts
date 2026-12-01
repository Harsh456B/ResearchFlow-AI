import { NextRequest, NextResponse } from "next/server";
import { citationFieldsSchema, citationListQuerySchema } from "@/lib/schemas/citation";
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

export async function GET(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const parsed = citationListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid citation filters." }, { status: 400 });
  const { search, projectId } = parsed.data;
  let query = auth.supabase.from("references").select("id,project_id,title,authors,year,journal,volume,issue,pages,doi,url,doi_check_status,doi_checked_at,created_at,updated_at,project:projects!inner(id,title)").eq("project.owner_id", auth.ownerId);
  if (projectId !== "all") query = query.eq("project_id", projectId);
  if (search) query = query.ilike("title", `%${search.replace(/[%,()]/g, " ")}%`);
  const { data, error } = await query.order("title", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load citations. Please try again." }, { status: 500 });
  return NextResponse.json({ citations: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = citationFieldsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the citation details." }, { status: 400 });
  const values = parsed.data;
  const doi = values.doi ? normalizeDoi(values.doi) : null;
  const { data, error } = await auth.supabase.from("references").insert({
    project_id: values.projectId,
    title: values.title,
    authors: values.authors,
    year: values.year ?? null,
    journal: values.journal ?? null,
    volume: values.volume ?? null,
    issue: values.issue ?? null,
    pages: values.pages ?? null,
    doi,
    url: values.url ?? null,
  }).select("id,project_id,title,authors,year,journal,volume,issue,pages,doi,url,doi_check_status,doi_checked_at,created_at,updated_at").single();
  if (error?.code === "23505") return NextResponse.json({ error: "This DOI is already saved for that manuscript." }, { status: 409 });
  if (error?.code === "42501") return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  if (error || !data) return NextResponse.json({ error: "Could not save citation. Please try again." }, { status: 500 });
  return NextResponse.json({ citation: data }, { status: 201 });
}
