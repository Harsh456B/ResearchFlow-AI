import { NextRequest, NextResponse } from "next/server";
import { reviewerCommentUpdateSchema } from "@/lib/schemas/reviewer";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ commentId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError || typeof claims?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage reviewer comments." }, { status: 401 });
  const { commentId } = await params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = reviewerCommentUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the comment details." }, { status: 400 });
  const value = parsed.data;
  const patch = { ...(value.roundLabel !== undefined ? { round_label: value.roundLabel || null } : {}), ...(value.reviewerLabel !== undefined ? { reviewer_label: value.reviewerLabel || null } : {}), ...(value.body !== undefined ? { body: value.body } : {}), ...(value.receivedAt !== undefined ? { received_at: value.receivedAt } : {}) };
  const { data, error } = await supabase.from("reviewer_comments").update(patch).eq("id", commentId).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update reviewer comment." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Reviewer comment not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ commentId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || typeof data?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage reviewer comments." }, { status: 401 });
  const { commentId } = await params;
  const result = await supabase.from("reviewer_comments").delete().eq("id", commentId).select("id").maybeSingle();
  if (result.error) return NextResponse.json({ error: "Could not delete reviewer comment." }, { status: 500 });
  if (!result.data) return NextResponse.json({ error: "Reviewer comment not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
