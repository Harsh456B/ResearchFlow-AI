import { NextRequest, NextResponse } from "next/server";
import { manuscriptPatchSchema } from "@/lib/schemas/manuscript";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

async function authorized() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage manuscripts." }, { status: 401 }) };
  return { supabase, ownerId };
}

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  const auth = await authorized();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  const { data, error } = await auth.supabase.from("projects").select("id,title,description,status,archived_at,created_at,updated_at").eq("id", id).eq("owner_id", auth.ownerId).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load manuscript." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  return NextResponse.json({ manuscript: data });
}

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await authorized();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  let update: Record<string, unknown>;
  if (typeof body === "object" && body !== null && "archived" in body && typeof body.archived === "boolean" && Object.keys(body).length === 1) {
    update = { archived_at: body.archived ? new Date().toISOString() : null };
  } else {
    const parsed = manuscriptPatchSchema.safeParse(body);
    if (!parsed.success || Object.keys(parsed.data).length === 0) return NextResponse.json({ error: parsed.success ? "Enter at least one field to update." : parsed.error.issues[0]?.message ?? "Check the manuscript details." }, { status: 400 });
    update = parsed.data;
  }
  const { data, error } = await auth.supabase.from("projects").update(update).eq("id", id).eq("owner_id", auth.ownerId).select("id,title,description,status,archived_at,created_at,updated_at").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update manuscript. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  return NextResponse.json({ manuscript: data });
}

export async function DELETE(_request: NextRequest, context: Context) {
  const auth = await authorized();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  const { data, error } = await auth.supabase.from("projects").delete().eq("id", id).eq("owner_id", auth.ownerId).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not delete manuscript. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
