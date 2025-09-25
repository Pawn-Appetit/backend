import { z } from "zod";

// Error response schema
export const ErrorResponseSchema = z.object({
  success: z.boolean().default(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    data: z.record(z.string(), z.unknown()).optional(),
    path: z.array(z.string()).optional(),
  }),
  data: z.record(z.string(), z.unknown()).optional(),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

// Health check schemas
export const HealthResponseSchema = z.object({
  status: z.string(),
  timestamp: z.string(),
  uptime: z.number(),
  version: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const TauriReleasesHeadersSchema = z.object({
  "x-include-prereleases": z
    .string()
    .optional()
    .transform((val) => val === "true"),
});
export type TauriReleasesHeaders = z.infer<typeof TauriReleasesHeadersSchema>;
