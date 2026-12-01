import { NextRequest, NextResponse } from "next/server";
import { reviewerCommentListSchema, reviewerCommentSchema } from "@/lib/schemas/reviewer";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

async function context() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage reviewer comments." }, { status: 401 }) };
  return { supabase, ownerId };
}

export async function GET(request: NextRequest) {
  const auth = await context();
  if ("response" in auth) return auth.response;
  const parsed = reviewerCommentListSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid comment filters." }, { status: 400 });
  let query = auth.supabase.from("reviewer_comments").select("id,submission_id,round_label,reviewer_label,body,received_at,created_at,updated_at,submission:submissions!inner(id,journal_name,project_id,project:projects!inner(id,title))").eq("submission.project.owner_id", auth.ownerId).order("received_at", { ascending: false });
  if (parsed.data.submissionId) query = query.eq("submission_id", parsed.data.submissionId);
  if (parsed.data.projectId) query = query.eq("submission.project_id", parsed.data.projectId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load reviewer comments." }, { status: 500 });
  return NextResponse.json({ comments: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await context();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = reviewerCommentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the comment details." }, { status: 400 });
  const value = parsed.data;
  const projectId = request.nextUrl.searchParams.get("projectId");
  if (projectId) {
    const { data: submission } = await auth.supabase.from("submissions").select("id").eq("id", value.submissionId).eq("project_id", projectId).maybeSingle();
    if (!submission) return NextResponse.json({ error: "Submission not found in this manuscript." }, { status: 404 });
  }
  const { data, error } = await auth.supabase.from("reviewer_comments").insert({ submission_id: value.submissionId, round_label: value.roundLabel || null, reviewer_label: value.reviewerLabel || null, body: value.body, ...(value.receivedAt ? { received_at: value.receivedAt } : {}) }).select("id,submission_id,round_label,reviewer_label,body,received_at,created_at,updated_at").single();
  if (error?.code === "42501") return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  if (error || !data) return NextResponse.json({ error: "Could not save reviewer comment." }, { status: 500 });
  return NextResponse.json({ comment: data }, { status: 201 });
}
