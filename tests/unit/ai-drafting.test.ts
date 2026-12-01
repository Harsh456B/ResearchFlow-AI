import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { calculateReservation, calculateUsageCost, createGroqResponse, draftRevisionTasks, getAiRuntimeConfig } from "@/lib/ai/draft-tasks";
import { reviewerCommentSchema, revisionTaskSchema, taskDraftsSchema } from "@/lib/schemas/reviewer";

const baseEnv = {
  AI_ENABLED: "true", AI_PROVIDER: "openai", OPENAI_API_KEY: "test-only-mock", AI_MODEL: "mock-model",
  SUPABASE_SERVICE_ROLE_KEY: "test-only-mock-service-role",
  AI_PRICING_VERIFIED_AT: new Date().toISOString().slice(0, 10), AI_MAX_INPUT_CHARS: "1000", AI_MAX_OUTPUT_TOKENS: "300",
  AI_DAILY_REQUEST_LIMIT: "4", AI_MONTHLY_SPEND_LIMIT_USD: "1", AI_INPUT_PRICE_PER_1M_USD: "0.5", AI_OUTPUT_PRICE_PER_1M_USD: "2",
};

describe("reviewer comment and task validation", () => {
  it("validates bounded comments and deadline tasks", () => {
    expect(reviewerCommentSchema.safeParse({ submissionId: "10000000-0000-4000-8000-000000000001", body: "Synthetic reviewer note" }).success).toBe(true);
    expect(reviewerCommentSchema.safeParse({ submissionId: "bad", body: "   " }).success).toBe(false);
    expect(revisionTaskSchema.safeParse({ submissionId: "10000000-0000-4000-8000-000000000001", title: "Clarify method", dueAt: "2026-12-15", source: "ai_draft" }).success).toBe(true);
    expect(revisionTaskSchema.safeParse({ submissionId: "10000000-0000-4000-8000-000000000001", title: "", dueAt: "tomorrow" }).success).toBe(false);
  });

  it("parses mocked structured output and never needs a network call in tests", async () => {
    const createResponse = vi.fn(async () => ({ outputText: JSON.stringify({ tasks: [{ title: "Check sample size", details: "Add the sample-size rationale to the methods." }] }), inputTokens: 38, outputTokens: 22 }));
    await expect(draftRevisionTasks("Synthetic comment", "mock-model", 300, createResponse)).resolves.toMatchObject({ tasks: [{ title: "Check sample size" }], inputTokens: 38, outputTokens: 22 });
    expect(createResponse).toHaveBeenCalledTimes(1);
    await expect(draftRevisionTasks("Synthetic comment", "mock-model", 300, async () => ({ outputText: "not json" }))).rejects.toThrow();
    expect(taskDraftsSchema.safeParse({ tasks: [{ title: "valid", details: "valid" }], extra: true }).success).toBe(false);
  });

  it("uses the Groq SDK with strict JSON Schema and validates its mocked completion", async () => {
    const create = vi.fn(async () => ({
      choices: [{ message: { content: JSON.stringify({ tasks: [{ title: "Check sample size", details: "Add the sample-size rationale." }] }) } }],
      usage: { prompt_tokens: 41, completion_tokens: 19 },
    }));
    const mockClient = { chat: { completions: { create } } };
    const groqResponse = (input: Parameters<typeof createGroqResponse>[0]) => createGroqResponse(input, mockClient as never);
    await expect(draftRevisionTasks("Synthetic reviewer comment", "openai/gpt-oss-20b", 300, groqResponse)).resolves.toMatchObject({
      tasks: [{ title: "Check sample size", details: "Add the sample-size rationale." }], inputTokens: 41, outputTokens: 19,
    });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      model: "openai/gpt-oss-20b", max_tokens: 300,
      response_format: expect.objectContaining({ type: "json_schema", json_schema: expect.objectContaining({ strict: true }) }),
    }), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    create.mockResolvedValueOnce({ choices: [{ message: { content: JSON.stringify({ tasks: [{ title: "", details: "bad" }] }) } }], usage: { prompt_tokens: 2, completion_tokens: 2 } });
    await expect(draftRevisionTasks("Synthetic reviewer comment", "openai/gpt-oss-20b", 300, groqResponse)).rejects.toThrow();
  });

  it("fails closed when credentials, current pricing, or cost limits are not configured", () => {
    expect(getAiRuntimeConfig({ ...baseEnv, OPENAI_API_KEY: "" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PROVIDER: "groq", GROQ_API_KEY: "" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PROVIDER: "other", GROQ_API_KEY: "mock-only" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, SUPABASE_SERVICE_ROLE_KEY: "" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PRICING_VERIFIED_AT: "" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PRICING_VERIFIED_AT: "2020-01-01" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_MONTHLY_SPEND_LIMIT_USD: "" })).toBeNull();
    expect(getAiRuntimeConfig({ ...baseEnv, AI_ENABLED: "false" })).toBeNull();
    expect(getAiRuntimeConfig(baseEnv)).toMatchObject({ model: "mock-model", dailyRequestLimit: 4, monthlySpendLimit: 1 });
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PROVIDER: "groq", GROQ_API_KEY: "mock-only", AI_MODEL: "openai/gpt-oss-20b" })).toMatchObject({ provider: "groq", model: "openai/gpt-oss-20b" });
    expect(getAiRuntimeConfig({ ...baseEnv, AI_PROVIDER: "groq", GROQ_API_KEY: "mock-only", AI_MODEL: "unsupported-model" })).toBeNull();
  });

  it("reserves the maximum bounded cost and reconciles actual usage conservatively", () => {
    const config = getAiRuntimeConfig(baseEnv)!;
    expect(calculateReservation(config)).toBeGreaterThan(0);
    expect(calculateUsageCost(20, 10, config)).toBe(0.00003);
  });
});
