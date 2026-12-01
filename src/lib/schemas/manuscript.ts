import { z } from "zod";

export const manuscriptStatuses = ["idea", "drafting", "ready_to_submit", "archived"] as const;

export const manuscriptInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a manuscript title.").max(300),
  description: z.string().trim().max(10000).nullable().optional().transform((value) => value === undefined ? undefined : value || null),
  status: z.enum(manuscriptStatuses).default("idea"),
});

export const manuscriptPatchSchema = z.object({
  title: z.string().trim().min(1, "Enter a manuscript title.").max(300).optional(),
  description: z.string().trim().max(10000).nullable().optional().transform((value) => value === undefined ? undefined : value || null),
  status: z.enum(manuscriptStatuses).optional(),
});
export type ManuscriptInput = z.infer<typeof manuscriptInputSchema>;

export const manuscriptListQuerySchema = z.object({
  search: z.string().trim().max(200).default(""),
  status: z.enum(manuscriptStatuses).or(z.literal("all")).default("all"),
  archived: z.enum(["include", "only", "exclude"]).default("exclude"),
  sort: z.enum(["updated", "created", "title", "status"]).default("updated"),
  direction: z.enum(["asc", "desc"]).default("desc"),
});
