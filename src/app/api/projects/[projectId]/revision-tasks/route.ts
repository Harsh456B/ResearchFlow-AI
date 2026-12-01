import { NextRequest, NextResponse } from "next/server";
import { revisionTaskListSchema, revisionTaskSchema } from "@/lib/schemas/reviewer";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function GET(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient(); const { data, error: authError } = await supabase.auth.getClaims();
  if (authError || typeof data?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage revision tasks." }, { status: 401 });
  const { projectId } = await params;
  const parsed = revisionTaskListSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid task filters." }, { status: 400 });
  let query = supabase.from("revision_tasks").select("id,submission_id,reviewer_comment_id,title,details,status,due_at,source,created_at,updated_at,submission:submissions!inner(id,journal_name,project_id,project:projects!inner(id,title))").eq("submission.project_id", projectId).eq("submission.project.owner_id", data.claims.sub).order("due_at", { ascending: true, nullsFirst: false });
  if (parsed.data.submissionId) query = query.eq("submission_id", parsed.data.submissionId);
  if (parsed.data.status !== "all") query = query.eq("status", parsed.data.status);
  const result = await query;
  if (result.error) return NextResponse.json({ error: "Could not load revision tasks." }, { status: 500 });
  return NextResponse.json({ tasks: result.data ?? [] });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient(); const { data, error: authError } = await supabase.auth.getClaims();
  if (authError || typeof data?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage revision tasks." }, { status: 401 });
  const { projectId } = await params; let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = revisionTaskSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the task details." }, { status: 400 });
  const value = parsed.data; const dueAt = value.dueAt ? `${value.dueAt}T12:00:00.000Z` : null;
  const { data: ownedSubmission } = await supabase.from("submissions").select("id").eq("id", value.submissionId).eq("project_id", projectId).maybeSingle();
  if (!ownedSubmission) return NextResponse.json({ error: "Submission not found in this manuscript." }, { status: 404 });
  const { data: task, error } = await supabase.from("revision_tasks").insert({ submission_id: value.submissionId, reviewer_comment_id: value.reviewerCommentId ?? null, title: value.title, details: value.details ?? null, status: value.status ?? "open", due_at: dueAt, source: value.source ?? "manual" }).select("id,submission_id,reviewer_comment_id,title,details,status,due_at,source,created_at,updated_at").single();
  if (error?.code === "42501") return NextResponse.json({ error: "Submission or reviewer comment not found." }, { status: 404 });
  if (error || !task) return NextResponse.json({ error: "Could not save revision task." }, { status: 500 });
  return NextResponse.json({ task }, { status: 201 });
}
