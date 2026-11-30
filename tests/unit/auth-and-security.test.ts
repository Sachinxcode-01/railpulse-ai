import { describe, expect, it } from "vitest";
import {
  defaultLocalAuthService,
  handleAdminAuditSummary,
  handleCreateReport,
  handleGetMe,
  handleGetMyReports,
  routeApiRequest,
  verifyJwtToken,
} from "../../services/api/src/index";

describe("Phase 14 Authentication and Security", () => {
  it("supports registration, email verification, sign in, password recovery, sign out, and account deletion", async () => {
    const email = `commuter-${Date.now()}@example.com`;
    const strongPassword = "RailPulse!2026";
    const newPassword = "RailPulse!2027";

    const signUpRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/signup",
      sourceIp: "10.0.0.1",
      body: { email, password: strongPassword },
    });
    expect(signUpRes.statusCode).toBe(201);

    // Unverified user cannot sign in
    const blockedSignIn = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/signin",
      sourceIp: "10.0.0.2",
      body: { email, password: strongPassword },
    });
    expect(blockedSignIn.statusCode).toBe(403);

    const verifyRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/verify-email",
      sourceIp: "10.0.0.3",
      body: { email, code: "123456" },
    });
    expect(verifyRes.statusCode).toBe(200);

    const signInRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/signin",
      sourceIp: "10.0.0.4",
      body: { email, password: strongPassword },
    });
    expect(signInRes.statusCode).toBe(200);
    expect(signInRes.body.ok).toBe(true);
    if (!signInRes.body.ok) return;

    const session = signInRes.body.data as {
      idToken: string;
      accessToken: string;
      user: { role: string; email: string };
    };
    expect(session.user.role).toBe("commuter");

    // Verify RS256 JWT cryptographically
    const principal = await verifyJwtToken(session.idToken, {
      jwksOverride: defaultLocalAuthService.getJwks(),
      userPoolId: "local-pool",
      clientId: "local-client",
    });
    expect(principal.role).toBe("commuter");
    expect(principal.email).toBe(email);

    // Password recovery flow
    const forgotRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/forgot-password",
      sourceIp: "10.0.0.5",
      body: { email },
    });
    expect(forgotRes.statusCode).toBe(200);

    const confirmForgotRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/confirm-forgot-password",
      sourceIp: "10.0.0.6",
      body: { email, code: "654321", newPassword },
    });
    expect(confirmForgotRes.statusCode).toBe(200);

    // Sign out revokes token
    const signOutRes = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/signout",
      headers: { authorization: `Bearer ${session.idToken}` },
      body: {},
    });
    expect(signOutRes.statusCode).toBe(200);

    const afterSignOut = await handleGetMe({
      method: "GET",
      path: "/v1/auth/me",
      headers: { authorization: `Bearer ${session.idToken}` },
    });
    expect(afterSignOut.statusCode).toBe(401);

    // Re-sign in with new password and delete account
    const reSignIn = await routeApiRequest({
      method: "POST",
      path: "/v1/auth/signin",
      sourceIp: "10.0.0.7",
      body: { email, password: newPassword },
    });
    expect(reSignIn.statusCode).toBe(200);
    if (!reSignIn.body.ok) return;
    const newSession = reSignIn.body.data as { idToken: string };

    const deleteRes = await routeApiRequest({
      method: "DELETE",
      path: "/v1/auth/account",
      headers: { authorization: `Bearer ${newSession.idToken}` },
    });
    expect(deleteRes.statusCode).toBe(200);
  });

  it("enforces guest/commuter/administrator RBAC and ignores frontend role flags", async () => {
    const commuter = defaultLocalAuthService.seedUser({
      email: "rbac-commuter@example.com",
      password: "RailPulse!2026",
      groups: ["Commuter"],
    });
    const admin = defaultLocalAuthService.seedUser({
      email: "rbac-admin@example.com",
      password: "RailPulse!2026",
      groups: ["Administrator"],
    });

    const commuterToken = defaultLocalAuthService.signJwtForUser(commuter, "id");
    const adminToken = defaultLocalAuthService.signJwtForUser(admin, "id");

    // Guest is allowed on public demo/journey endpoints
    const guestPublic = await routeApiRequest({
      method: "GET",
      path: "/v1/lines",
    });
    expect(guestPublic.statusCode).toBe(200);

    // Guest is blocked from protected endpoints
    const guestMe = await handleGetMe({
      method: "GET",
      path: "/v1/auth/me",
    });
    expect(guestMe.statusCode).toBe(401);

    // Commuter spoofing frontend role headers cannot access admin endpoint
    const spoofedAdmin = await handleAdminAuditSummary({
      method: "GET",
      path: "/v1/admin/audit-summary",
      headers: {
        authorization: `Bearer ${commuterToken}`,
        "x-user-role": "administrator",
        "x-role": "admin",
      },
      query: { role: "administrator" },
    });
    expect(spoofedAdmin.statusCode).toBe(403);

    // Verified Administrator succeeds
    const validAdmin = await handleAdminAuditSummary({
      method: "GET",
      path: "/v1/admin/audit-summary",
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(validAdmin.statusCode).toBe(200);

    // Tampered JWT is rejected with 401
    const tampered = `${commuterToken.slice(0, -4)}AAAA`;
    const tamperedRes = await handleGetMe({
      method: "GET",
      path: "/v1/auth/me",
      headers: { authorization: `Bearer ${tampered}` },
    });
    expect(tamperedRes.statusCode).toBe(401);
  });

  it("scopes personal report history to the authenticated user and protects report creation", async () => {
    const userA = defaultLocalAuthService.seedUser({
      email: "user-a@example.com",
      password: "RailPulse!2026",
      groups: ["Commuter"],
    });
    const userB = defaultLocalAuthService.seedUser({
      email: "user-b@example.com",
      password: "RailPulse!2026",
      groups: ["Commuter"],
    });

    const tokenA = defaultLocalAuthService.signJwtForUser(userA, "id");
    const tokenB = defaultLocalAuthService.signJwtForUser(userB, "id");

    const reportRes = await handleCreateReport({
      method: "POST",
      path: "/v1/reports",
      headers: { authorization: `Bearer ${tokenA}` },
      body: {
        line: "WR",
        stationCode: "DR",
        trainCode: "wr-auth-test",
        coachNumber: 4,
        crowdLevel: "moderate",
        isSimulated: false,
      },
    });
    expect(reportRes.statusCode).toBe(201);

    const reportsA = await handleGetMyReports({
      method: "GET",
      path: "/v1/auth/reports",
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(reportsA.statusCode).toBe(200);
    if (reportsA.body.ok) {
      expect(reportsA.body.data.length).toBeGreaterThan(0);
    }

    const reportsB = await handleGetMyReports({
      method: "GET",
      path: "/v1/auth/reports",
      headers: { authorization: `Bearer ${tokenB}` },
    });
    expect(reportsB.statusCode).toBe(200);
    if (reportsB.body.ok) {
      expect(reportsB.body.data.length).toBe(0);
    }
  });

  it("applies rate limiting on authentication endpoints", async () => {
    const attackerIp = "198.51.100.99";
    let lastStatus = 200;
    for (let i = 0; i < 16; i++) {
      const res = await routeApiRequest({
        method: "POST",
        path: "/v1/auth/signin",
        sourceIp: attackerIp,
        body: { email: "nonexistent@example.com", password: "WrongPassword!1" },
      });
      lastStatus = res.statusCode;
    }
    expect(lastStatus).toBe(429);
  });
});
