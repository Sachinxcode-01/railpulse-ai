import type { ZodType, ZodTypeDef } from "zod";
import { AppError } from "../errors/app-error";

export function parseWithSchema<TOutput>(
  schema: ZodType<TOutput, ZodTypeDef, unknown>,
  input: unknown,
  label = "request",
): TOutput {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError("VALIDATION_ERROR", `Invalid ${label} payload.`, 400, {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  return result.data;
}
