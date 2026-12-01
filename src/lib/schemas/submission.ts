import { z } from "zod";

export const submissionStatuses = ["planned", "submitted", "under_review", "revision_requested", "accepted", "rejected", "withdrawn"] as const;
const optionalDate = z.union([z.string().date("Enter a valid date."), z.literal(""), z.null()]).optional().transform((value) => value || null);

export const submissionFieldsSchema = z.object({
  projectId: z.string().uuid("Select a manuscript."),
  journalName: z.string().trim().min(1, "Enter a journal name.").max(300),
  version: z.string().trim().max(100).nullable().optional().transform((value) => value?.trim() || null),
  status: z.enum(submissionStatuses).default("planned"),
  submittedAt: optionalDate,
  decisionAt: optionalDate,
  expectedDecisionAt: optionalDate,
  revisionDeadline: optionalDate,
}).superRefine((values, ctx) => {
  const { submittedAt, decisionAt, expectedDecisionAt, revisionDeadline } = values;
  if (submittedAt && decisionAt && decisionAt < submittedAt) ctx.addIssue({ code: "custom", path: ["decisionAt"], message: "Decision date must be on or after the submission date." });
  if (submittedAt && expectedDecisionAt && expectedDecisionAt < submittedAt) ctx.addIssue({ code: "custom", path: ["expectedDecisionAt"], message: "Expected decision date must be on or after the submission date." });
  const decisionAnchor = decisionAt ?? submittedAt;
  if (revisionDeadline && decisionAnchor && revisionDeadline < decisionAnchor) ctx.addIssue({ code: "custom", path: ["revisionDeadline"], message: "Revision deadline must be on or after the decision or submission date." });
});

export const submissionPatchSchema = submissionFieldsSchema;

export const submissionListQuerySchema = z.object({
  search: z.string().trim().max(200).default(""),
  projectId: z.string().uuid().or(z.literal("all")).default("all"),
  status: z.enum(submissionStatuses).or(z.literal("all")).default("all"),
  sort: z.enum(["updated", "journal", "status", "submitted", "expected", "decision", "revision"]).default("updated"),
  direction: z.enum(["asc", "desc"]).default("desc"),
});

export type SubmissionFields = z.infer<typeof submissionFieldsSchema>;
