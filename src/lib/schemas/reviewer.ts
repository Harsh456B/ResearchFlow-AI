import { z } from "zod";

const uuid = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}).nullable().optional();

export const reviewerCommentSchema = z.object({
  submissionId: uuid,
  roundLabel: z.string().trim().max(100).nullable().optional(),
  reviewerLabel: z.string().trim().max(100).nullable().optional(),
  body: z.string().trim().min(1).max(20_000),
  receivedAt: z.string().datetime().optional(),
});

export const reviewerCommentUpdateSchema = reviewerCommentSchema.omit({ submissionId: true }).partial();

export const revisionTaskSchema = z.object({
  submissionId: uuid,
  reviewerCommentId: uuid.nullable().optional(),
  title: z.string().trim().min(1).max(500),
  details: z.string().trim().max(10_000).nullable().optional(),
  dueAt: date,
  status: z.enum(["open", "done"]).optional(),
  source: z.enum(["manual", "ai_draft"]).optional(),
});

export const revisionTaskUpdateSchema = revisionTaskSchema.omit({ submissionId: true }).partial();

export const reviewerCommentListSchema = z.object({ submissionId: uuid.optional(), projectId: uuid.optional() });
export const revisionTaskListSchema = z.object({ submissionId: uuid.optional(), status: z.enum(["open", "done", "all"]).default("all") });
export const draftTaskRequestSchema = z.object({ optedIn: z.literal(true) });

export const taskDraftsSchema = z.object({
  tasks: z.array(z.object({ title: z.string().trim().min(1).max(500), details: z.string().trim().min(1).max(2000) }).strict()).min(1).max(5),
}).strict();

export type TaskDraft = z.infer<typeof taskDraftsSchema>["tasks"][number];
