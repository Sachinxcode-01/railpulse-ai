import {
  AuthConfirmForgotPasswordRequestSchema,
  AuthForgotPasswordRequestSchema,
  AuthSignInRequestSchema,
  AuthSignUpRequestSchema,
  AuthVerifyEmailRequestSchema,
  PrivacySettingsSchema,
  type AdminAuditSummary,
  type AuthActionMessage,
  type AuthSessionResponse,
  type AuthUserProfile,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { InMemoryRateLimiter } from "../../core/throttling";
import { parseWithSchema } from "../../core/validation";
import {
  defaultCrowdReportsRepository,
  type CrowdReportRecord,
  type CrowdReportsRepository,
} from "../crowd-reports/crowd-reports.repository";
import { resolveAuthService, type AuthService } from "./cognito-auth.service";
import { extractBearerToken, requireRole, resolveAuthPrincipal } from "./jwt-verifier";

// Stricter rate limit for authentication mutations to prevent brute-force attempts
export const authRateLimiter = new InMemoryRateLimiter(15, 60_000);

function getJwtVerifyOptions(authService: AuthService) {
  const jwksOverride = authService.getJwks();
  return {
    ...(jwksOverride ? { jwksOverride } : {}),
    isRevoked: (token: string) => authService.isTokenRevoked(token),
    ...(authService.mode === "local_dev"
      ? {
          userPoolId: process.env.COGNITO_USER_POOL_ID ?? "local-pool",
          clientId: process.env.COGNITO_CLIENT_ID ?? "local-client",
        }
      : {}),
  };
}

export async function handleSignUp(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    authRateLimiter.consume(`signup:${ctx.sourceIp ?? "anonymous"}`);
    const input = parseWithSchema(AuthSignUpRequestSchema, ctx.body);
    const service = resolveAuthService(serviceOverride);
    const data = await service.signUp(input);
    return { statusCode: 201, data };
  });
}

export async function handleVerifyEmail(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    authRateLimiter.consume(`verify:${ctx.sourceIp ?? "anonymous"}`);
    const input = parseWithSchema(AuthVerifyEmailRequestSchema, ctx.body);
    const service = resolveAuthService(serviceOverride);
    const data = await service.verifyEmail(input);
    return { statusCode: 200, data };
  });
}

export async function handleSignIn(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthSessionResponse>> {
  return executeApiHandler(ctx, async () => {
    authRateLimiter.consume(`signin:${ctx.sourceIp ?? "anonymous"}`);
    const input = parseWithSchema(AuthSignInRequestSchema, ctx.body);
    const service = resolveAuthService(serviceOverride);
    const data = await service.signIn(input);
    return { statusCode: 200, data };
  });
}

export async function handleForgotPassword(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    authRateLimiter.consume(`forgot:${ctx.sourceIp ?? "anonymous"}`);
    const input = parseWithSchema(AuthForgotPasswordRequestSchema, ctx.body);
    const service = resolveAuthService(serviceOverride);
    const data = await service.forgotPassword(input.email);
    return { statusCode: 200, data };
  });
}

export async function handleConfirmForgotPassword(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    authRateLimiter.consume(`confirm-forgot:${ctx.sourceIp ?? "anonymous"}`);
    const input = parseWithSchema(AuthConfirmForgotPasswordRequestSchema, ctx.body);
    const service = resolveAuthService(serviceOverride);
    const data = await service.confirmForgotPassword(input.email, input.code, input.newPassword);
    return { statusCode: 200, data };
  });
}

export async function handleSignOut(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    const verified = requireRole(principal, ["commuter", "administrator"]);
    const token = extractBearerToken(ctx.headers) ?? verified.rawToken;
    const data = await service.signOut(token);
    return { statusCode: 200, data };
  });
}

export async function handleGetMe(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthUserProfile>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    const verified = requireRole(principal, ["commuter", "administrator"]);
    const data = await service.getProfile(verified);
    return { statusCode: 200, data };
  });
}

export async function handleUpdatePrivacy(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthUserProfile>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    const verified = requireRole(principal, ["commuter", "administrator"]);
    const settings = parseWithSchema(PrivacySettingsSchema, ctx.body);
    const data = await service.updatePrivacy(verified, settings);
    return { statusCode: 200, data };
  });
}

export async function handleDeleteAccount(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
): Promise<HttpResponse<AuthActionMessage>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    const verified = requireRole(principal, ["commuter", "administrator"]);
    const data = await service.deleteAccount(verified);
    return { statusCode: 200, data };
  });
}

export async function handleGetMyReports(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
  repoOverride?: CrowdReportsRepository,
): Promise<HttpResponse<CrowdReportRecord[]>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    const verified = requireRole(principal, ["commuter", "administrator"]);
    const repo = repoOverride ?? defaultCrowdReportsRepository;
    const all = await repo.listObservations({ includeSimulated: false });
    // Restricted resource access: commuters only see their own session/user reports
    const own = all.filter((r) => r.sessionId === verified.sub);
    return { statusCode: 200, data: own };
  });
}

export async function handleAdminAuditSummary(
  ctx: ApiRequestContext,
  serviceOverride?: AuthService,
  repoOverride?: CrowdReportsRepository,
): Promise<HttpResponse<AdminAuditSummary>> {
  return executeApiHandler(ctx, async () => {
    const service = resolveAuthService(serviceOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, getJwtVerifyOptions(service));
    // Strictly administrator-only; frontend role flags are ignored
    requireRole(principal, ["administrator"]);

    const repo = repoOverride ?? defaultCrowdReportsRepository;
    const allWithSim = await repo.listObservations({ includeSimulated: true });
    const realOnly = allWithSim.filter((r) => !r.isSimulated);

    return {
      statusCode: 200,
      data: {
        totalReportsRecorded: realOnly.length,
        simulatedReportsExcluded: allWithSim.length - realOnly.length,
        registeredUsersCount: service.getRegisteredUsersCount(),
        cognitoConfigured: Boolean(process.env.COGNITO_USER_POOL_ID && process.env.COGNITO_CLIENT_ID),
        generatedAtIso: new Date().toISOString(),
      },
    };
  });
}
