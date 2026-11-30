"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { SpotlightCard } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Input, Switch } from "@/components/ui/form-controls";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import {
  confirmPasswordRecovery,
  deleteUserAccount,
  requestPasswordRecovery,
  signInWithCognito,
  signOutSession,
  signUpWithCognito,
  updateUserPrivacy,
  verifyEmailWithCognito,
} from "@/services/auth-api";
import { useAuthStore } from "@/stores/auth-store";

type AuthMode = "signin" | "register" | "verify" | "recover";

const AUTH_TABS: readonly { id: AuthMode; label: string }[] = [
  { id: "signin", label: "Sign In" },
  { id: "register", label: "Register" },
  { id: "verify", label: "Verify Email" },
  { id: "recover", label: "Recover" },
];

export function AuthPortal() {
  const { session, hydrated, hydrate, setSession, updateUser, clearSession } = useAuthStore();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [recoveryRequested, setRecoveryRequested] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const passwordChecks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(password) },
    { label: "Lowercase", ok: /[a-z]/.test(password) },
    { label: "Number", ok: /[0-9]/.test(password) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      if (mode === "signin") {
        const res = await signInWithCognito({ email, password });
        setSession(res);
        setStatusMessage("Signed in securely.");
      } else if (mode === "register") {
        const res = await signUpWithCognito({ email, password });
        setStatusMessage(res.message);
        setMode("verify");
      } else if (mode === "verify") {
        const res = await verifyEmailWithCognito({ email, code });
        setStatusMessage(res.message);
        setMode("signin");
      } else if (mode === "recover") {
        if (!recoveryRequested) {
          const res = await requestPasswordRecovery({ email });
          setStatusMessage(res.message);
          setRecoveryRequested(true);
        } else {
          const res = await confirmPasswordRecovery({ email, code, newPassword: password });
          setStatusMessage(res.message);
          setRecoveryRequested(false);
          setMode("signin");
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Authentication request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    if (!session) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await signOutSession(session.accessToken);
    } catch {
      // Clear local session even if remote revocation fails
    } finally {
      clearSession();
      setStatusMessage("Signed out.");
      setSubmitting(false);
    }
  }

  async function handlePrivacyToggle(field: "anonymousReportingOnly" | "retainReportHistory", value: boolean) {
    if (!session) return;
    setErrorMessage(null);
    const nextSettings = { ...session.user.privacySettings, [field]: value };
    try {
      const updated = await updateUserPrivacy(session.idToken, nextSettings);
      updateUser(updated);
      setStatusMessage("Privacy preferences updated.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to update privacy settings.");
    }
  }

  async function handleDeleteAccount() {
    if (!session) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await deleteUserAccount(session.accessToken);
      clearSession();
      setConfirmDelete(false);
      setStatusMessage("Your account and profile have been deleted.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Account deletion failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <Panel className="mx-auto max-w-lg py-10 text-center text-xs text-(--rp-text-muted)">
        Loading session state...
      </Panel>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <MonoLabel>PHASE 14 · AMAZON COGNITO &amp; SECURITY</MonoLabel>
          <span className="rounded border border-crowd-low/40 bg-crowd-low/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-crowd-low">
            MINIMAL PII · EMAIL ONLY
          </span>
        </div>
        <Heading as="h1" size="xl">
          Commuter Authentication &amp; Privacy
        </Heading>
        <Text variant="muted" className="text-sm">
          Sign in to submit verified commuter reports and manage your privacy controls—or continue
          as a Guest to explore the interactive demonstration without an account.
        </Text>
      </div>

      {/* Guest Exploration Notice */}
      <Panel className="flex flex-wrap items-center justify-between gap-3 border-(--rp-accent)/30 bg-(--rp-accent-soft)">
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
          <div>
            <p className="font-semibold text-(--rp-text)">Guest Exploration Allowed</p>
            <p className="text-(--rp-text-muted)">
              No account is required to inspect the 12-coach demo radar, heatmaps, or journey
              planner.
            </p>
          </div>
        </div>
        <Link
          href="/demo"
          className="inline-flex min-h-9 items-center rounded-lg border border-(--rp-border) bg-(--rp-bg-elevated) px-3 text-xs font-semibold text-(--rp-text) hover:border-(--rp-accent)"
        >
          Explore Guest Demo
        </Link>
      </Panel>

      {statusMessage && (
        <Panel className="flex items-center gap-2 border-crowd-low/40 bg-crowd-low/10 text-xs text-crowd-low">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </Panel>
      )}

      {errorMessage && (
        <Panel className="border-crowd-severe/40 bg-crowd-severe/10 text-xs text-crowd-severe">
          {errorMessage}
        </Panel>
      )}

      {session ? (
        /* Authenticated Session & Privacy Controls */
        <div className="grid gap-6 md:grid-cols-2">
          <SpotlightCard className="rounded-xl">
            <Card className="h-full p-6">
              <CardHeader className="p-0 pb-4">
                <div className="flex items-center justify-between">
                  <MonoLabel>ACTIVE SESSION</MonoLabel>
                  <span className="rounded border border-(--rp-accent)/40 bg-(--rp-accent-soft) px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-(--rp-accent)">
                    {session.user.role}
                  </span>
                </div>
                <CardTitle className="mt-2 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-crowd-low" aria-hidden="true" />
                  <span>{session.user.email}</span>
                </CardTitle>
                <CardDescription>
                  Authorization role is enforced server-side from verified Cognito JWT claims.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-0">
                <Panel className="space-y-1.5 font-mono text-[11px] text-(--rp-text-muted)">
                  <div className="flex justify-between">
                    <span>Auth Provider</span>
                    <span className="text-(--rp-text)">{session.authMode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Email Verified</span>
                    <span className="text-crowd-low">
                      {session.user.emailVerified ? "VERIFIED" : "PENDING"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Groups</span>
                    <span className="text-(--rp-text)">
                      {session.user.groups.length > 0 ? session.user.groups.join(", ") : "Commuter"}
                    </span>
                  </div>
                </Panel>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  loading={submitting}
                  className="w-full cursor-pointer gap-2"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </Button>
              </CardContent>
            </Card>
          </SpotlightCard>

          <SpotlightCard className="rounded-xl">
            <Card className="h-full p-6">
              <CardHeader className="p-0 pb-4">
                <MonoLabel>PRIVACY &amp; ACCOUNT CONTROLS</MonoLabel>
                <CardTitle className="mt-2">Data Minimization</CardTitle>
                <CardDescription>
                  Control how your commuter observations are stored and exercise self-service
                  account deletion.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-0">
                <div className="rounded-lg border border-(--rp-border) bg-(--rp-surface) p-3">
                  <Switch
                    label="Anonymous Reporting Only"
                    description="Omit user display metadata from aggregated coach snapshots."
                    checked={session.user.privacySettings.anonymousReportingOnly}
                    onCheckedChange={(checked) =>
                      void handlePrivacyToggle("anonymousReportingOnly", checked)
                    }
                  />
                </div>

                <div className="rounded-lg border border-(--rp-border) bg-(--rp-surface) p-3">
                  <Switch
                    label="Retain Personal Report History"
                    description="Allow viewing your own past submissions under /v1/auth/reports."
                    checked={session.user.privacySettings.retainReportHistory}
                    onCheckedChange={(checked) =>
                      void handlePrivacyToggle("retainReportHistory", checked)
                    }
                  />
                </div>

                <div className="border-t border-(--rp-border) pt-3">
                  {!confirmDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDelete(true)}
                      className="cursor-pointer gap-2 text-crowd-severe hover:bg-crowd-severe/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete Account</span>
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-crowd-severe/40 bg-crowd-severe/10 p-3">
                      <p className="text-xs font-semibold text-crowd-severe">
                        Confirm permanent Cognito account deletion?
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          loading={submitting}
                          onClick={handleDeleteAccount}
                          className="cursor-pointer"
                        >
                          Confirm Delete
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmDelete(false)}
                          className="cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </SpotlightCard>
        </div>
      ) : (
        /* Unauthenticated Auth Form Card */
        <SpotlightCard className="mx-auto max-w-lg rounded-xl">
          <Card className="p-6">
            <div
              className="mb-6 grid grid-cols-4 gap-1 rounded-lg border border-(--rp-border) bg-(--rp-surface) p-1"
              role="tablist"
              aria-label="Authentication mode"
            >
              {AUTH_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.id}
                  onClick={() => {
                    setMode(tab.id);
                    setErrorMessage(null);
                    setStatusMessage(null);
                  }}
                  className={cn(
                    "cursor-pointer rounded-md px-2 py-2 text-xs font-semibold transition-colors",
                    mode === tab.id
                      ? "bg-(--rp-bg-elevated) text-(--rp-accent) shadow-(--rp-shadow-sm)"
                      : "text-(--rp-text-muted) hover:text-(--rp-text)",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Email Address" htmlFor="auth-email">
                <Input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="commuter@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FormField>

              {(mode === "signin" || mode === "register" || (mode === "recover" && recoveryRequested)) && (
                <FormField
                  label={mode === "recover" ? "New Password" : "Password"}
                  htmlFor="auth-password"
                >
                  <div className="relative">
                    <Input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-(--rp-text-muted) hover:text-(--rp-text)"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </FormField>
              )}

              {(mode === "register" || (mode === "recover" && recoveryRequested)) && (
                <div className="flex flex-wrap gap-1.5">
                  {passwordChecks.map((check) => (
                    <span
                      key={check.label}
                      className={cn(
                        "rounded border px-2 py-0.5 font-mono text-[10px]",
                        check.ok
                          ? "border-crowd-low/40 bg-crowd-low/12 text-crowd-low"
                          : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-subtle)",
                      )}
                    >
                      {check.label}
                    </span>
                  ))}
                </div>
              )}

              {(mode === "verify" || (mode === "recover" && recoveryRequested)) && (
                <FormField label="Verification Code" htmlFor="auth-code">
                  <Input
                    id="auth-code"
                    type="text"
                    required
                    inputMode="numeric"
                    placeholder="123456"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </FormField>
              )}

              <Button
                type="submit"
                variant="primary"
                loading={submitting}
                className="w-full cursor-pointer gap-2"
              >
                {mode === "signin" && <Lock className="h-4 w-4" aria-hidden="true" />}
                {mode === "register" && <UserCheck className="h-4 w-4" aria-hidden="true" />}
                {mode === "verify" && <MailCheck className="h-4 w-4" aria-hidden="true" />}
                {mode === "recover" && <KeyRound className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {mode === "signin"
                    ? "Sign In with Cognito"
                    : mode === "register"
                      ? "Create Commuter Account"
                      : mode === "verify"
                        ? "Verify Email Code"
                        : recoveryRequested
                          ? "Confirm New Password"
                          : "Send Recovery Code"}
                </span>
              </Button>
            </form>
          </Card>
        </SpotlightCard>
      )}
    </div>
  );
}
