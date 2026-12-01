import { NextRequest, NextResponse } from "next/server";
import { calculateReservation, calculateUsageCost, createGroqResponse, createOpenAIResponse, draftRevisionTasks, getAiRuntimeConfig } from "@/lib/ai/draft-tasks";
import { draftTaskRequestSchema } from "@/lib/schemas/reviewer";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function POST(request: NextRequest, { params }: { params: Promise<{ commentId: string }> }) {
  if (!getSupabasePublicConfig()) return NextResponse.json({ error: "Database is not configured. Manual task entry is available." }, { status: 503 });
  const supabase = await createClient(); const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = claims?.claims?.sub;
  if (authError || typeof ownerId !== "string") return NextResponse.json({ error: "Sign in to request task drafts." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request. Manual task entry is available." }, { status: 400 }); }
  const consent = draftTaskRequestSchema.safeParse(body);
  if (!consent.success) return NextResponse.json({ error: "Review the privacy notice and opt in before requesting AI drafts." }, { status: 400 });
  const config = getAiRuntimeConfig();
  if (!config) return NextResponse.json({ error: "AI drafting is not configured with a recently verified model price and usage limits. Add tasks manually." }, { status: 503 });
  const { commentId } = await params;
  const { data: comment, error: commentError } = await supabase.from("reviewer_comments").select("id,submission_id,body").eq("id", commentId).maybeSingle();
  if (commentError || !comment) return NextResponse.json({ error: "Reviewer comment not found. Add tasks manually." }, { status: 404 });
  if (comment.body.length > config.maxInputChars) return NextResponse.json({ error: `This comment exceeds the configured ${config.maxInputChars}-character AI input limit. Add tasks manually.` }, { status: 413 });
  const reservation = Math.max(calculateReservation(config), 0.000001);
  let usageClient;
  try { usageClient = createAdminClient(); } catch { return NextResponse.json({ error: "AI usage controls are not configured. Add tasks manually." }, { status: 503 }); }
  const reserve = await usageClient.rpc("reserve_ai_usage", { p_owner_id: ownerId, p_request_limit: config.dailyRequestLimit, p_monthly_limit: config.monthlySpendLimit, p_reservation: reservation });
  if (reserve.error) return NextResponse.json({ error: "AI usage controls are unavailable. Add tasks manually." }, { status: 503 });
  if (!reserve.data) return NextResponse.json({ error: "AI daily request or monthly spend limit reached. Add tasks manually." }, { status: 429 });

  try {
    const adapter = config.provider === "groq" ? createGroqResponse : createOpenAIResponse;
    const result = await draftRevisionTasks(comment.body, config.model, config.maxOutputTokens, adapter);
    const hasProviderUsage = typeof result.inputTokens === "number" && typeof result.outputTokens === "number";
    const inputTokens = hasProviderUsage ? result.inputTokens! : config.maxInputChars * 4 + 512;
    const outputTokens = hasProviderUsage ? result.outputTokens! : config.maxOutputTokens;
    const costEstimate = hasProviderUsage ? calculateUsageCost(inputTokens, outputTokens, config) : reservation;
    const settle = await usageClient.rpc("settle_ai_usage", { p_owner_id: ownerId, p_reservation: reservation, p_input_tokens: inputTokens, p_output_tokens: outputTokens, p_cost_estimate: costEstimate, p_succeeded: true });
    if (settle.error) return NextResponse.json({ error: "Drafts were generated but usage could not be recorded. Do not retry until limits are checked; manual task entry is available." }, { status: 503 });
    return NextResponse.json({ tasks: result.tasks, provider: config.provider, label: "AI-generated draft. Review and accept each task before it is saved." });
  } catch {
    await usageClient.rpc("settle_ai_usage", { p_owner_id: ownerId, p_reservation: reservation, p_input_tokens: 0, p_output_tokens: 0, p_cost_estimate: 0, p_succeeded: false });
    return NextResponse.json({ error: "AI drafting is temporarily unavailable. The comment was not changed; add tasks manually." }, { status: 502 });
  }
}
