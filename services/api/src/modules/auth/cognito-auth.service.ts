import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import type {
  AuthActionMessage,
  AuthSessionResponse,
  AuthSignInRequest,
  AuthSignUpRequest,
  AuthUserProfile,
  AuthVerifyEmailRequest,
  PrivacySettings,
} from "@railpulse/contracts";
import { AppError } from "../../errors/app-error";
import { deriveRoleFromGroups, type JwkWithKid, type VerifiedPrincipal } from "./jwt-verifier";

export interface AuthService {
  readonly mode: "cognito" | "local_dev";
  getJwks(): readonly JwkWithKid[] | undefined;
  isTokenRevoked(token: string): boolean;
  signUp(input: AuthSignUpRequest): Promise<AuthActionMessage>;
  verifyEmail(input: AuthVerifyEmailRequest): Promise<AuthActionMessage>;
  signIn(input: AuthSignInRequest): Promise<AuthSessionResponse>;
  forgotPassword(email: string): Promise<AuthActionMessage>;
  confirmForgotPassword(email: string, code: string, newPassword: string): Promise<AuthActionMessage>;
  signOut(accessToken: string): Promise<AuthActionMessage>;
  getProfile(principal: VerifiedPrincipal): Promise<AuthUserProfile>;
  updatePrivacy(principal: VerifiedPrincipal, settings: PrivacySettings): Promise<AuthUserProfile>;
  deleteAccount(principal: VerifiedPrincipal): Promise<AuthActionMessage>;
  getRegisteredUsersCount(): number;
}

interface LocalUserRecord {
  sub: string;
  email: string;
  password: string;
  verified: boolean;
  verificationCode: string;
  resetCode: string | null;
  groups: string[];
  privacySettings: PrivacySettings;
}

export class InMemoryLocalAuthService implements AuthService {
  public readonly mode = "local_dev" as const;
  private readonly users = new Map<string, LocalUserRecord>();
  private readonly revokedTokens = new Set<string>();
  private readonly kid = "railpulse-local-dev-key";
  private readonly privateKeyPem: string;
  private readonly publicJwk: JwkWithKid;

  constructor() {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    this.privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const exportedJwk = publicKey.export({ format: "jwk" }) as JwkWithKid;
    this.publicJwk = { ...exportedJwk, kid: this.kid, alg: "RS256", use: "sig" };
  }

  public getJwks(): readonly JwkWithKid[] {
    return [this.publicJwk];
  }

  public isTokenRevoked(token: string): boolean {
    return this.revokedTokens.has(token);
  }

  public signJwtForUser(
    user: { sub: string; email: string; groups: string[]; verified: boolean },
    tokenUse: "id" | "access" = "id",
    expiresInSeconds = 3600,
  ): string {
    const nowSec = Math.floor(Date.now() / 1000);
    const region = process.env.AWS_REGION ?? "ap-south-1";
    const poolId = process.env.COGNITO_USER_POOL_ID ?? "local-pool";
    const clientId = process.env.COGNITO_CLIENT_ID ?? "local-client";

    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: this.kid })).toString(
      "base64url",
    );
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.sub,
        email: user.email,
        email_verified: user.verified,
        "cognito:groups": user.groups,
        iss: `https://cognito-idp.${region}.amazonaws.com/${poolId}`,
        ...(tokenUse === "id" ? { aud: clientId } : { client_id: clientId }),
        token_use: tokenUse,
        jti: randomUUID(),
        iat: nowSec,
        exp: nowSec + expiresInSeconds,
      }),
    ).toString("base64url");

    const signature = sign("RSA-SHA256", Buffer.from(`${header}.${payload}`, "utf8"), this.privateKeyPem).toString(
      "base64url",
    );
    return `${header}.${payload}.${signature}`;
  }

  public seedUser(params: {
    email: string;
    password: string;
    groups?: string[];
    verified?: boolean;
  }): LocalUserRecord {
    const normalizedEmail = params.email.trim().toLowerCase();
    const record: LocalUserRecord = {
      sub: `usr-${randomUUID()}`,
      email: normalizedEmail,
      password: params.password,
      verified: params.verified ?? true,
      verificationCode: "123456",
      resetCode: null,
      groups: params.groups ?? ["Commuter"],
      privacySettings: {
        anonymousReportingOnly: true,
        retainReportHistory: true,
      },
    };
    this.users.set(normalizedEmail, record);
    return record;
  }

  public async signUp(input: AuthSignUpRequest): Promise<AuthActionMessage> {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (this.users.has(normalizedEmail)) {
      throw new AppError("CONFLICT", "An account with this email already exists.", 409);
    }

    this.users.set(normalizedEmail, {
      sub: `usr-${randomUUID()}`,
      email: normalizedEmail,
      password: input.password,
      verified: false,
      verificationCode: "123456",
      resetCode: null,
      groups: ["Commuter"],
      privacySettings: {
        anonymousReportingOnly: true,
        retainReportHistory: true,
      },
    });

    return {
      message: "Registration created. Verify your email with the 6-digit code (local dev code: 123456).",
      email: normalizedEmail,
      requiresEmailVerification: true,
    };
  }

  public async verifyEmail(input: AuthVerifyEmailRequest): Promise<AuthActionMessage> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);
    if (!user || user.verificationCode !== input.code.trim()) {
      throw new AppError("VALIDATION_ERROR", "Invalid email or verification code.", 400);
    }
    user.verified = true;
    return {
      message: "Email verified successfully. You can now sign in.",
      email: normalizedEmail,
      requiresEmailVerification: false,
    };
  }

  public async signIn(input: AuthSignInRequest): Promise<AuthSessionResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);
    if (!user || user.password !== input.password) {
      throw new AppError("UNAUTHORIZED", "Invalid email or password.", 401);
    }
    if (!user.verified) {
      throw new AppError("FORBIDDEN", "Please verify your email address before signing in.", 403);
    }

    const idToken = this.signJwtForUser(user, "id", 3600);
    const accessToken = this.signJwtForUser(user, "access", 3600);

    return {
      accessToken,
      idToken,
      expiresInSeconds: 3600,
      authMode: "local_dev",
      user: {
        sub: user.sub,
        email: user.email,
        role: deriveRoleFromGroups(user.groups),
        groups: user.groups,
        emailVerified: user.verified,
        privacySettings: user.privacySettings,
      },
    };
  }

  public async forgotPassword(email: string): Promise<AuthActionMessage> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);
    if (user) {
      user.resetCode = "654321";
    }
    return {
      message:
        "If an account exists for that email, a recovery code has been issued (local dev code: 654321).",
      email: normalizedEmail,
    };
  }

  public async confirmForgotPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<AuthActionMessage> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.users.get(normalizedEmail);
    if (!user || user.resetCode !== code.trim()) {
      throw new AppError("VALIDATION_ERROR", "Invalid recovery code.", 400);
    }
    user.password = newPassword;
    user.resetCode = null;
    return {
      message: "Password updated successfully. Sign in with your new password.",
      email: normalizedEmail,
    };
  }

  public async signOut(accessToken: string): Promise<AuthActionMessage> {
    this.revokedTokens.add(accessToken);
    return { message: "Signed out and session revoked." };
  }

  public async getProfile(principal: VerifiedPrincipal): Promise<AuthUserProfile> {
    const user = [...this.users.values()].find((u) => u.sub === principal.sub);
    return {
      sub: principal.sub,
      email: principal.email,
      role: principal.role,
      groups: principal.groups,
      emailVerified: principal.emailVerified,
      privacySettings: user?.privacySettings ?? {
        anonymousReportingOnly: true,
        retainReportHistory: true,
      },
    };
  }

  public async updatePrivacy(
    principal: VerifiedPrincipal,
    settings: PrivacySettings,
  ): Promise<AuthUserProfile> {
    const user = [...this.users.values()].find((u) => u.sub === principal.sub);
    if (user) {
      user.privacySettings = settings;
    }
    return {
      sub: principal.sub,
      email: principal.email,
      role: principal.role,
      groups: principal.groups,
      emailVerified: principal.emailVerified,
      privacySettings: settings,
    };
  }

  public async deleteAccount(principal: VerifiedPrincipal): Promise<AuthActionMessage> {
    this.revokedTokens.add(principal.rawToken);
    for (const [email, user] of this.users.entries()) {
      if (user.sub === principal.sub) {
        this.users.delete(email);
      }
    }
    return { message: "Account and associated personal profile deleted." };
  }

  public getRegisteredUsersCount(): number {
    return this.users.size;
  }
}

export class AwsCognitoAuthService implements AuthService {
  public readonly mode = "cognito" as const;
  private readonly privacyStore = new Map<string, PrivacySettings>();
  private readonly revokedTokens = new Set<string>();

  constructor(
    private readonly region: string,
    private readonly userPoolId: string,
    private readonly clientId: string,
  ) {}

  public getJwks(): undefined {
    return undefined;
  }

  public isTokenRevoked(token: string): boolean {
    return this.revokedTokens.has(token);
  }

  private async callCognito<T>(operation: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`https://cognito-idp.${this.region}.amazonaws.com/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": `AWSCognitoIdentityProviderService.${operation}`,
      },
      body: JSON.stringify(body),
    });

    const payload = (await res.json()) as { __type?: string; message?: string } & T;
    if (!res.ok) {
      const msg = payload.message ?? "Cognito authentication request failed.";
      if (payload.__type?.includes("NotAuthorizedException")) {
        throw new AppError("UNAUTHORIZED", msg, 401);
      }
      if (payload.__type?.includes("UsernameExistsException")) {
        throw new AppError("CONFLICT", msg, 409);
      }
      throw new AppError("VALIDATION_ERROR", msg, 400);
    }
    return payload;
  }

  public async signUp(input: AuthSignUpRequest): Promise<AuthActionMessage> {
    await this.callCognito("SignUp", {
      ClientId: this.clientId,
      Username: input.email,
      Password: input.password,
      UserAttributes: [{ Name: "email", Value: input.email }],
    });
    return {
      message: "Verification code sent to your email via Amazon Cognito.",
      email: input.email,
      requiresEmailVerification: true,
    };
  }

  public async verifyEmail(input: AuthVerifyEmailRequest): Promise<AuthActionMessage> {
    await this.callCognito("ConfirmSignUp", {
      ClientId: this.clientId,
      Username: input.email,
      ConfirmationCode: input.code,
    });
    return {
      message: "Email verified. You can now sign in.",
      email: input.email,
      requiresEmailVerification: false,
    };
  }

  public async signIn(input: AuthSignInRequest): Promise<AuthSessionResponse> {
    const result = await this.callCognito<{
      AuthenticationResult?: {
        AccessToken?: string;
        IdToken?: string;
        RefreshToken?: string;
        ExpiresIn?: number;
      };
    }>("InitiateAuth", {
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: this.clientId,
      AuthParameters: {
        USERNAME: input.email,
        PASSWORD: input.password,
      },
    });

    const auth = result.AuthenticationResult;
    if (!auth?.IdToken || !auth.AccessToken) {
      throw new AppError("UNAUTHORIZED", "Cognito did not return session tokens.", 401);
    }

    const claims = JSON.parse(
      Buffer.from(auth.IdToken.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as { sub?: string; email?: string; "cognito:groups"?: string[]; email_verified?: boolean };
    const groups = Array.isArray(claims["cognito:groups"]) ? claims["cognito:groups"] : [];

    return {
      accessToken: auth.AccessToken,
      idToken: auth.IdToken,
      ...(auth.RefreshToken ? { refreshToken: auth.RefreshToken } : {}),
      expiresInSeconds: auth.ExpiresIn ?? 3600,
      authMode: "cognito",
      user: {
        sub: claims.sub ?? "cognito-user",
        email: claims.email ?? input.email,
        role: deriveRoleFromGroups(groups),
        groups,
        emailVerified: claims.email_verified === true,
        privacySettings: this.privacyStore.get(claims.sub ?? "") ?? {
          anonymousReportingOnly: true,
          retainReportHistory: true,
        },
      },
    };
  }

  public async forgotPassword(email: string): Promise<AuthActionMessage> {
    await this.callCognito("ForgotPassword", {
      ClientId: this.clientId,
      Username: email,
    });
    return {
      message: "If an account exists, a password recovery code was sent via Amazon Cognito.",
      email,
    };
  }

  public async confirmForgotPassword(
    email: string,
    code: string,
    newPassword: string,
  ): Promise<AuthActionMessage> {
    await this.callCognito("ConfirmForgotPassword", {
      ClientId: this.clientId,
      Username: email,
      ConfirmationCode: code,
      Password: newPassword,
    });
    return { message: "Password updated via Amazon Cognito.", email };
  }

  public async signOut(accessToken: string): Promise<AuthActionMessage> {
    this.revokedTokens.add(accessToken);
    try {
      await this.callCognito("GlobalSignOut", { AccessToken: accessToken });
    } catch {
      // Token may be an ID token or already expired; local revocation still applies
    }
    return { message: "Signed out globally." };
  }

  public async getProfile(principal: VerifiedPrincipal): Promise<AuthUserProfile> {
    return {
      sub: principal.sub,
      email: principal.email,
      role: principal.role,
      groups: principal.groups,
      emailVerified: principal.emailVerified,
      privacySettings: this.privacyStore.get(principal.sub) ?? {
        anonymousReportingOnly: true,
        retainReportHistory: true,
      },
    };
  }

  public async updatePrivacy(
    principal: VerifiedPrincipal,
    settings: PrivacySettings,
  ): Promise<AuthUserProfile> {
    this.privacyStore.set(principal.sub, settings);
    return this.getProfile(principal);
  }

  public async deleteAccount(principal: VerifiedPrincipal): Promise<AuthActionMessage> {
    this.revokedTokens.add(principal.rawToken);
    await this.callCognito("DeleteUser", { AccessToken: principal.rawToken });
    this.privacyStore.delete(principal.sub);
    return { message: "Cognito account deleted." };
  }

  public getRegisteredUsersCount(): number {
    return this.privacyStore.size;
  }
}

export const defaultLocalAuthService = new InMemoryLocalAuthService();

export function resolveAuthService(override?: AuthService): AuthService {
  if (override) return override;
  const poolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;
  const region = process.env.AWS_REGION ?? "ap-south-1";
  if (poolId && clientId) {
    return new AwsCognitoAuthService(region, poolId, clientId);
  }
  return defaultLocalAuthService;
}
