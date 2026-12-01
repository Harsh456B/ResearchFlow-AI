import { describe, expect, it } from "vitest";
import { submissionFieldsSchema, submissionListQuerySchema, submissionStatuses } from "@/lib/schemas/submission";

const projectId = "10000000-0000-4000-8000-000000000001";
const valid = { projectId, journalName: " Synthetic Journal ", version: " v1 ", status: "submitted", submittedAt: "2026-06-02", expectedDecisionAt: "2026-07-15", decisionAt: null, revisionDeadline: null };

describe("submission validation", () => {
  it("normalizes valid fields and supports all planned workflow statuses", () => {
    expect(submissionFieldsSchema.parse(valid)).toMatchObject({ journalName: "Synthetic Journal", version: "v1", submittedAt: "2026-06-02" });
    expect(submissionStatuses).toEqual(["planned", "submitted", "under_review", "revision_requested", "accepted", "rejected", "withdrawn"]);
  });

  it("rejects missing journals, unknown statuses, and invalid calendar dates", () => {
    expect(submissionFieldsSchema.safeParse({ ...valid, journalName: " " }).success).toBe(false);
    expect(submissionFieldsSchema.safeParse({ ...valid, status: "in_review" }).success).toBe(false);
    expect(submissionFieldsSchema.safeParse({ ...valid, submittedAt: "2026-02-30" }).success).toBe(false);
  });

  it("requires dates to follow the relevant submission and decision dates", () => {
    expect(submissionFieldsSchema.safeParse({ ...valid, expectedDecisionAt: "2026-05-01" }).success).toBe(false);
    expect(submissionFieldsSchema.safeParse({ ...valid, decisionAt: "2026-05-01" }).success).toBe(false);
    expect(submissionFieldsSchema.safeParse({ ...valid, decisionAt: "2026-07-20", revisionDeadline: "2026-07-19" }).success).toBe(false);
  });

  it("validates submission filters and sorting", () => {
    expect(submissionListQuerySchema.parse({})).toMatchObject({ search: "", projectId: "all", status: "all", sort: "updated", direction: "desc" });
    expect(submissionListQuerySchema.safeParse({ projectId, status: "withdrawn", sort: "revision", direction: "asc" }).success).toBe(true);
    expect(submissionListQuerySchema.safeParse({ status: "unknown" }).success).toBe(false);
  });
});
