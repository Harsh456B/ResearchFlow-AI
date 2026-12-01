import { NextRequest, NextResponse } from "next/server";
import { manuscriptInputSchema, manuscriptListQuerySchema } from "@/lib/schemas/manuscript";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

async function authenticatedClient() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage manuscripts." }, { status: 401 }) };
  return { supabase, ownerId };
}

export async function GET(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = manuscriptListQuerySchema.safeParse(params);
  if (!parsed.success) return NextResponse.json({ error: "Invalid manuscript filters." }, { status: 400 });
  const { search, status, archived, sort, direction } = parsed.data;
  let query = auth.supabase.from("projects").select("id,title,description,status,archived_at,created_at,updated_at").eq("owner_id", auth.ownerId);
  if (archived === "exclude") query = query.is("archived_at", null);
  if (archived === "only") query = query.not("archived_at", "is", null);
  if (status !== "all") query = query.eq("status", status);
  if (search) query = query.ilike("title", `%${search.replace(/[%,()]/g, " ")}%`);
  const column = { updated: "updated_at", created: "created_at", title: "title", status: "status" }[sort];
  const { data, error } = await query.order(column, { ascending: direction === "asc" });
  if (error) return NextResponse.json({ error: "Could not load manuscripts. Please try again." }, { status: 500 });
  return NextResponse.json({ manuscripts: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = manuscriptInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the manuscript details." }, { status: 400 });
  const { data, error } = await auth.supabase.from("projects").insert({ ...parsed.data, owner_id: auth.ownerId }).select("id,title,description,status,archived_at,created_at,updated_at").single();
  if (error || !data) return NextResponse.json({ error: "Could not create manuscript. Please try again." }, { status: 500 });
  return NextResponse.json({ manuscript: data }, { status: 201 });
}
