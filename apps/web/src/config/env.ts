import { parseEnv, WebEnvSchema, type WebEnv } from "@railpulse/validation";

export function getWebEnv(): WebEnv {
  return parseEnv(
    WebEnvSchema,
    {
      NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
      NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
      NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    },
    "web",
  );
}
