import { z } from "zod";

export const GradeSchema = z.object({
  unit: z
    .number()
    .int()
    .min(1)
    .describe("Unit number"),
  grade: z
    .number()
    .min(1)
    .max(10)
    .describe("Grade for the unit"),
});

