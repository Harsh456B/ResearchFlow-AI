import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function GET() {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = claims?.claims?.sub;
  if (authError || typeof ownerId !== "string") return NextResponse.json({ error: "Sign in to view deadlines." }, { status: 401 });

  const [submissionResult, taskResult] = await Promise.all([
    supabase.from("submissions").select("id,project_id,journal_name,status,decision_due_at,revision_due_at,project:projects!inner(id,title,status,owner_id)").eq("project.owner_id", ownerId),
    supabase.from("revision_tasks").select("id,submission_id,title,status,due_at,submission:submissions!inner(id,journal_name,project_id,project:projects!inner(id,title,status,owner_id))").eq("submission.project.owner_id", ownerId),
  ]);
  if (submissionResult.error || taskResult.error) return NextResponse.json({ error: "Could not load deadlines. Please try again." }, { status: 500 });
  return NextResponse.json({ submissions: submissionResult.data ?? [], tasks: taskResult.data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}
