import { NextRequest, NextResponse } from "next/server";
import { submissionPatchSchema, submissionFieldsSchema } from "@/lib/schemas/submission";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

const columns = "id,project_id,journal_name,status,submitted_at,decision_due_at,decision_at,revision_due_at,version_label,created_at,updated_at,project:projects!inner(id,title)";
type Context = { params: Promise<{ id: string }> };

async function authenticatedClient() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage submissions." }, { status: 401 }) };
  return { supabase };
}

function toDatabase(values: ReturnType<typeof submissionFieldsSchema.parse>) {
  const date = (value: string | null | undefined) => value ? `${value}T12:00:00.000Z` : null;
  return { project_id: values.projectId, journal_name: values.journalName, version_label: values.version ?? null, status: values.status, submitted_at: date(values.submittedAt), decision_at: date(values.decisionAt), decision_due_at: date(values.expectedDecisionAt), revision_due_at: date(values.revisionDeadline) };
}

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = submissionPatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the submission details." }, { status: 400 });
  const { data, error } = await auth.supabase.from("submissions").update(toDatabase(parsed.data)).eq("id", id).select(columns).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update submission. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return NextResponse.json({ submission: data });
}

export async function DELETE(_request: NextRequest, context: Context) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  const { data, error } = await auth.supabase.from("submissions").delete().eq("id", id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not delete submission. Please try again." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
