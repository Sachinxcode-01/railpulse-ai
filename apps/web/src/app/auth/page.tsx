import { AppShell } from "@/components/navigation/app-shell";
import { AuthPortal } from "@/features/auth/auth-portal";

export default function AuthPage() {
  return (
    <AppShell>
      <AuthPortal />
    </AppShell>
  );
}
