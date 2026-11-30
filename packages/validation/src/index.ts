import { z } from "zod";

export const AppEnvSchema = z.enum(["development", "staging", "production", "test"]);

export const WebEnvSchema = z.object({
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default("http://localhost:4000"),
  NEXT_PUBLIC_DEMO_MODE: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  NEXT_PUBLIC_APP_ENV: AppEnvSchema.default("development"),
  NEXT_PUBLIC_COGNITO_USER_POOL_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_COGNITO_CLIENT_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_AWS_REGION: z.string().min(1).default("ap-south-1"),
});

export const ApiEnvSchema = z.object({
  NODE_ENV: AppEnvSchema.default("development"),
  AWS_REGION: z.string().min(1).default("ap-south-1"),
  DYNAMODB_TABLE_PREFIX: z.string().min(1).default("railpulse-dev"),
  S3_SCANNER_BUCKET: z.string().min(1).optional(),
  COGNITO_USER_POOL_ID: z.string().optional(),
  COGNITO_CLIENT_ID: z.string().optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type WebEnv = z.infer<typeof WebEnvSchema>;
export type ApiEnv = z.infer<typeof ApiEnvSchema>;

export class EnvValidationError extends Error {
  public readonly issues: z.ZodIssue[];

  constructor(scope: string, issues: z.ZodIssue[]) {
    const details = issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`).join("; ");
    super(`Invalid ${scope} environment configuration: ${details}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

export function parseEnv<T extends z.ZodTypeAny>(
  schema: T,
  raw: Record<string, string | undefined>,
  scope: string,
): z.infer<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new EnvValidationError(scope, result.error.issues);
  }
  return result.data;
}
