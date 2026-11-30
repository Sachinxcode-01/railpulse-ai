import { createPublicKey, verify, type JsonWebKey } from "node:crypto";
import type { UserRole } from "@railpulse/contracts";
import { AppError } from "../../errors/app-error";

export interface JwkWithKid extends JsonWebKey {
  kid?: string;
  use?: string;
  alg?: string;
}

export interface VerifiedPrincipal {
  role: Exclude<UserRole, "guest">;
  sub: string;
  email: string;
  groups: string[];
  emailVerified: boolean;
  tokenUse: "id" | "access";
  rawToken: string;
}

export type AuthPrincipal =
  | { role: "guest" }
  | VerifiedPrincipal;

export interface JwtVerifyOptions {
  region?: string;
  userPoolId?: string;
  clientId?: string;
  jwksOverride?: readonly JwkWithKid[];
  isRevoked?: (token: string) => boolean;
  nowSec?: number;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface JwtClaims {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  "cognito:groups"?: string[];
  iss?: string;
  aud?: string;
  client_id?: string;
  token_use?: string;
  exp?: number;
}

const jwksCache = new Map<string, { keys: JwkWithKid[]; fetchedAtMs: number }>();
const JWKS_TTL_MS = 10 * 60 * 1000;

function decodeBase64UrlJson<T>(segment: string): T {
  try {
    const json = Buffer.from(segment, "base64url").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    throw new AppError("UNAUTHORIZED", "Malformed JWT token.", 401);
  }
}

async function loadJwks(issuer: string, override?: readonly JwkWithKid[]): Promise<readonly JwkWithKid[]> {
  if (override) return override;

  const cached = jwksCache.get(issuer);
  if (cached && Date.now() - cached.fetchedAtMs < JWKS_TTL_MS) {
    return cached.keys;
  }

  const res = await fetch(`${issuer}/.well-known/jwks.json`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new AppError("UNAUTHORIZED", "Unable to fetch Cognito JWKS.", 401);
  }

  const data = (await res.json()) as { keys?: JwkWithKid[] };
  if (!Array.isArray(data.keys)) {
    throw new AppError("UNAUTHORIZED", "Invalid Cognito JWKS payload.", 401);
  }

  jwksCache.set(issuer, { keys: data.keys, fetchedAtMs: Date.now() });
  return data.keys;
}

export function deriveRoleFromGroups(groups: readonly string[]): Exclude<UserRole, "guest"> {
  if (groups.some((g) => g.toLowerCase() === "administrator" || g.toLowerCase() === "admin")) {
    return "administrator";
  }
  return "commuter";
}

export async function verifyJwtToken(
  token: string,
  options: JwtVerifyOptions = {},
): Promise<VerifiedPrincipal> {
  if (options.isRevoked?.(token)) {
    throw new AppError("UNAUTHORIZED", "Session has been signed out or revoked.", 401);
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new AppError("UNAUTHORIZED", "Invalid JWT structure.", 401);
  }

  const [headerB64, payloadB64, signatureB64] = parts as [string, string, string];
  const header = decodeBase64UrlJson<JwtHeader>(headerB64);
  const claims = decodeBase64UrlJson<JwtClaims>(payloadB64);

  if (header.alg !== "RS256" || !header.kid) {
    throw new AppError("UNAUTHORIZED", "Unsupported JWT algorithm or missing key ID.", 401);
  }

  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp <= nowSec) {
    throw new AppError("UNAUTHORIZED", "JWT token has expired.", 401);
  }

  const region = options.region ?? process.env.AWS_REGION ?? "ap-south-1";
  const userPoolId = options.userPoolId ?? process.env.COGNITO_USER_POOL_ID;
  const expectedIssuer = userPoolId
    ? `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`
    : claims.iss;

  if (!expectedIssuer || claims.iss !== expectedIssuer) {
    throw new AppError("UNAUTHORIZED", "Invalid JWT issuer.", 401);
  }

  if (claims.token_use !== "id" && claims.token_use !== "access") {
    throw new AppError("UNAUTHORIZED", "Invalid JWT token_use claim.", 401);
  }

  const clientId = options.clientId ?? process.env.COGNITO_CLIENT_ID;
  if (clientId) {
    const tokenAudience = claims.token_use === "id" ? claims.aud : claims.client_id;
    if (tokenAudience !== clientId) {
      throw new AppError("UNAUTHORIZED", "JWT audience does not match client ID.", 401);
    }
  }

  const keys = await loadJwks(expectedIssuer, options.jwksOverride);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    throw new AppError("UNAUTHORIZED", "Signing key not found in JWKS.", 401);
  }

  const publicKey = createPublicKey({ key: jwk, format: "jwk" });
  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
  const signature = Buffer.from(signatureB64, "base64url");
  const validSignature = verify("RSA-SHA256", signingInput, publicKey, signature);

  if (!validSignature) {
    throw new AppError("UNAUTHORIZED", "Invalid JWT signature.", 401);
  }

  if (!claims.sub) {
    throw new AppError("UNAUTHORIZED", "JWT missing subject claim.", 401);
  }

  const groups = Array.isArray(claims["cognito:groups"]) ? claims["cognito:groups"] : [];
  const role = deriveRoleFromGroups(groups);

  return {
    role,
    sub: claims.sub,
    email: claims.email ?? "commuter@railpulse.local",
    groups,
    emailVerified: claims.email_verified === true,
    tokenUse: claims.token_use,
    rawToken: token,
  };
}

export function extractBearerToken(headers?: Record<string, string | undefined>): string | null {
  if (!headers) return null;
  const entry = Object.entries(headers).find(([k]) => k.toLowerCase() === "authorization");
  const value = entry?.[1]?.trim();
  if (!value) return null;
  if (!value.toLowerCase().startsWith("bearer ")) {
    throw new AppError("UNAUTHORIZED", "Authorization header must use Bearer scheme.", 401);
  }
  const token = value.slice(7).trim();
  if (!token) {
    throw new AppError("UNAUTHORIZED", "Bearer token is empty.", 401);
  }
  return token;
}

export async function resolveAuthPrincipal(
  headers?: Record<string, string | undefined>,
  options: JwtVerifyOptions = {},
): Promise<AuthPrincipal> {
  const token = extractBearerToken(headers);
  if (!token) {
    return { role: "guest" };
  }
  return verifyJwtToken(token, options);
}

export function requireRole(
  principal: AuthPrincipal,
  allowedRoles: readonly Exclude<UserRole, "guest">[],
): VerifiedPrincipal {
  if (principal.role === "guest") {
    throw new AppError("UNAUTHORIZED", "Authentication required for this resource.", 401);
  }
  if (!allowedRoles.includes(principal.role)) {
    throw new AppError(
      "FORBIDDEN",
      "Your account role does not have permission to access this resource.",
      403,
    );
  }
  return principal;
}
