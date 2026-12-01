import { z } from "zod";

const nullableText = (max: number) => z.string().trim().max(max).nullable().optional().transform((value) => value === undefined ? undefined : value || null);

export const citationFieldsSchema = z.object({
  projectId: z.string().uuid("Select a manuscript."),
  title: z.string().trim().min(1, "Enter a citation title.").max(1000),
  authors: z.string().trim().max(5000).default(""),
  year: z.number().int().min(1000).max(9999).nullable().optional(),
  journal: nullableText(1000),
  volume: nullableText(100),
  issue: nullableText(100),
  pages: nullableText(100),
  doi: nullableText(500),
  url: z.union([z.string().trim().max(2000).url("Enter a valid HTTP(S) URL.").refine((value) => /^https?:\/\//i.test(value), "URL must start with http:// or https://."), z.literal("")]).nullable().optional().transform((value) => value === undefined ? undefined : value || null),
});

export const citationPatchSchema = citationFieldsSchema.partial().extend({ projectId: z.string().uuid().optional() });

export const citationListQuerySchema = z.object({
  search: z.string().trim().max(200).default(""),
  projectId: z.string().uuid().or(z.literal("all")).default("all"),
});

export const citationLookupSchema = z.object({
  doi: z.string().trim().min(1).max(500),
  current: z.object({
    title: z.string().max(1000).optional(),
    authors: z.string().max(5000).optional(),
    year: z.number().int().nullable().optional(),
    journal: z.string().max(1000).optional(),
    volume: z.string().max(100).optional(),
    issue: z.string().max(100).optional(),
    pages: z.string().max(100).optional(),
    doi: z.string().max(500).optional(),
    url: z.string().max(2000).optional(),
  }).optional(),
});

export type CitationFields = z.infer<typeof citationFieldsSchema>;
