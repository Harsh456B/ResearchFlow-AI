import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function GET() {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = claims?.claims?.sub;
  if (authError || typeof ownerId !== "string") return NextResponse.json({ error: "Sign in to view your dashboard." }, { status: 401 });

  const [manuscriptResult, submissionResult, taskResult] = await Promise.all([
    supabase.from("projects").select("id,title,status,archived_at,updated_at").eq("owner_id", ownerId).order("updated_at", { ascending: false }),
    supabase.from("submissions").select("id,project_id,journal_name,status,decision_due_at,revision_due_at,project:projects!inner(id,title,status,archived_at)").eq("project.owner_id", ownerId),
    supabase.from("revision_tasks").select("id,title,status,due_at,submission:submissions!inner(id,journal_name,project:projects!inner(id,title,status,archived_at))").eq("submission.project.owner_id", ownerId),
  ]);
  if (manuscriptResult.error || submissionResult.error || taskResult.error) return NextResponse.json({ error: "Could not load dashboard records. Please try again." }, { status: 500 });
  return NextResponse.json({ manuscripts: manuscriptResult.data ?? [], submissions: submissionResult.data ?? [], tasks: taskResult.data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}
