import { z } from "zod";

export const MISMATCH_CATEGORY_VALUES = [
  "spacing",
  "typography",
  "color",
  "radius_shadow",
  "alignment",
  "missing_or_extra",
  "copy",
  "iconography",
] as const;

export const mismatchCategorySchema = z.enum(MISMATCH_CATEGORY_VALUES);

export const mismatchSchema = z.object({
  severity: z.enum(["low", "medium", "high"]),
  category: mismatchCategorySchema,
  summary: z.string(),
  detail: z.string(),
  suggestedFix: z.string().optional(),
});

export const analyzeResponseSchema = z.object({
  mismatches: z.array(mismatchSchema),
});

export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;
export type Mismatch = z.infer<typeof mismatchSchema>;
export type MismatchCategory = z.infer<typeof mismatchCategorySchema>;
