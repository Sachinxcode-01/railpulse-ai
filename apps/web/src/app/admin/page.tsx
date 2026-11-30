import { AppShell } from "@/components/navigation/app-shell";
import { AdminAnalyticsDashboard } from "@/features/admin-analytics/admin-analytics-dashboard";

export default function AdminAnalyticsPage() {
  return (
    <AppShell>
      <AdminAnalyticsDashboard />
    </AppShell>
  );
}
