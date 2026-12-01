import { NextRequest, NextResponse } from "next/server";
import { submissionFieldsSchema, submissionListQuerySchema } from "@/lib/schemas/submission";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

const columns = "id,project_id,journal_name,status,submitted_at,decision_due_at,decision_at,revision_due_at,version_label,created_at,updated_at,project:projects!inner(id,title)";

async function authenticatedClient() {
  if (!getSupabasePublicConfig()) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 503 }) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return { response: NextResponse.json({ error: "Sign in to manage submissions." }, { status: 401 }) };
  return { supabase, ownerId };
}

function toDatabase(values: ReturnType<typeof submissionFieldsSchema.parse>) {
  const date = (value: string | null | undefined) => value ? `${value}T12:00:00.000Z` : null;
  return {
    project_id: values.projectId,
    journal_name: values.journalName,
    version_label: values.version ?? null,
    status: values.status,
    submitted_at: date(values.submittedAt),
    decision_at: date(values.decisionAt),
    decision_due_at: date(values.expectedDecisionAt),
    revision_due_at: date(values.revisionDeadline),
  };
}

export async function GET(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  const parsed = submissionListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams.entries()));
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission filters." }, { status: 400 });
  const { search, projectId, status, sort, direction } = parsed.data;
  let query = auth.supabase.from("submissions").select(columns).eq("project.owner_id", auth.ownerId);
  if (projectId !== "all") query = query.eq("project_id", projectId);
  if (status !== "all") query = query.eq("status", status);
  if (search) {
    const safeSearch = search.replace(/[%,()]/g, " ");
    query = query.or(`journal_name.ilike.%${safeSearch}%,version_label.ilike.%${safeSearch}%`);
  }
  const column = { updated: "updated_at", journal: "journal_name", status: "status", submitted: "submitted_at", expected: "decision_due_at", decision: "decision_at", revision: "revision_due_at" }[sort];
  const { data, error } = await query.order(column, { ascending: direction === "asc", nullsFirst: false });
  if (error) return NextResponse.json({ error: "Could not load submissions. Please try again." }, { status: 500 });
  return NextResponse.json({ submissions: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await authenticatedClient();
  if ("response" in auth) return auth.response;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = submissionFieldsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the submission details." }, { status: 400 });
  const { data, error } = await auth.supabase.from("submissions").insert(toDatabase(parsed.data)).select(columns).single();
  if (error?.code === "42501") return NextResponse.json({ error: "Manuscript not found." }, { status: 404 });
  if (error || !data) return NextResponse.json({ error: "Could not create submission. Please try again." }, { status: 500 });
  return NextResponse.json({ submission: data }, { status: 201 });
}
