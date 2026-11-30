import {
  AuthActionMessageSchema,
  AuthSessionResponseSchema,
  AuthUserProfileSchema,
  type AuthActionMessage,
  type AuthConfirmForgotPasswordRequest,
  type AuthForgotPasswordRequest,
  type AuthSessionResponse,
  type AuthSignInRequest,
  type AuthSignUpRequest,
  type AuthUserProfile,
  type AuthVerifyEmailRequest,
  type PrivacySettings,
} from "@railpulse/contracts";
import { getWebEnv } from "@/config/env";

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

function getApiBaseUrl(): string {
  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    throw new AuthApiError(
      "Authentication API endpoint is not configured (NEXT_PUBLIC_API_BASE_URL). Guests can continue exploring /demo and /planner without signing in.",
      "AUTH_API_UNCONNECTED",
    );
  }
  return getWebEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
}

async function postAuth<T>(
  path: string,
  body: unknown,
  schema: { safeParse: (v: unknown) => { success: boolean; data?: T } },
  token?: string,
  method: "POST" | "PATCH" | "DELETE" = "POST",
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(method !== "DELETE" ? { body: JSON.stringify(body) } : {}),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    data?: unknown;
    error?: { message?: string; code?: string };
  };

  if (!res.ok) {
    throw new AuthApiError(
      payload.error?.message ?? `Authentication request failed (${res.status}).`,
      payload.error?.code ?? `HTTP_${res.status}`,
    );
  }

  const parsed = schema.safeParse(payload.data ?? payload);
  if (!parsed.success || parsed.data === undefined) {
    throw new AuthApiError("Invalid response contract from auth API.", "INVALID_CONTRACT");
  }
  return parsed.data;
}

export async function signUpWithCognito(input: AuthSignUpRequest): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/signup", input, AuthActionMessageSchema);
}

export async function verifyEmailWithCognito(
  input: AuthVerifyEmailRequest,
): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/verify-email", input, AuthActionMessageSchema);
}

export async function signInWithCognito(input: AuthSignInRequest): Promise<AuthSessionResponse> {
  return postAuth("/v1/auth/signin", input, AuthSessionResponseSchema);
}

export async function requestPasswordRecovery(
  input: AuthForgotPasswordRequest,
): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/forgot-password", input, AuthActionMessageSchema);
}

export async function confirmPasswordRecovery(
  input: AuthConfirmForgotPasswordRequest,
): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/confirm-forgot-password", input, AuthActionMessageSchema);
}

export async function signOutSession(token: string): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/signout", {}, AuthActionMessageSchema, token, "POST");
}

export async function updateUserPrivacy(
  token: string,
  settings: PrivacySettings,
): Promise<AuthUserProfile> {
  return postAuth("/v1/auth/privacy", settings, AuthUserProfileSchema, token, "PATCH");
}

export async function deleteUserAccount(token: string): Promise<AuthActionMessage> {
  return postAuth("/v1/auth/account", {}, AuthActionMessageSchema, token, "DELETE");
}
