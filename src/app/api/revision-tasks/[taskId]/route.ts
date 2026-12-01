import { NextRequest, NextResponse } from "next/server";
import { revisionTaskUpdateSchema } from "@/lib/schemas/reviewer";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient(); const { data, error: authError } = await supabase.auth.getClaims();
  if (authError || typeof data?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage revision tasks." }, { status: 401 });
  const { taskId } = await params; let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = revisionTaskUpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the task details." }, { status: 400 });
  const value = parsed.data;
  const patch = { ...(value.reviewerCommentId !== undefined ? { reviewer_comment_id: value.reviewerCommentId } : {}), ...(value.title !== undefined ? { title: value.title } : {}), ...(value.details !== undefined ? { details: value.details } : {}), ...(value.status !== undefined ? { status: value.status } : {}), ...(value.dueAt !== undefined ? { due_at: value.dueAt ? `${value.dueAt}T12:00:00.000Z` : null } : {}) };
  const result = await supabase.from("revision_tasks").update(patch).eq("id", taskId).select("id").maybeSingle();
  if (result.error) return NextResponse.json({ error: "Could not update revision task." }, { status: 500 });
  if (!result.data) return NextResponse.json({ error: "Revision task not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient(); const { data, error } = await supabase.auth.getClaims();
  if (error || typeof data?.claims?.sub !== "string") return NextResponse.json({ error: "Sign in to manage revision tasks." }, { status: 401 });
  const { taskId } = await params; const result = await supabase.from("revision_tasks").delete().eq("id", taskId).select("id").maybeSingle();
  if (result.error) return NextResponse.json({ error: "Could not delete revision task." }, { status: 500 });
  if (!result.data) return NextResponse.json({ error: "Revision task not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
