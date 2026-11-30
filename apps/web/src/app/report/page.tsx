import { AppShell } from "@/components/navigation/app-shell";
import { Heading, Text } from "@/components/ui/typography";
import { FastReportWorkflow } from "@/features/reporting/fast-report-workflow";

export default function ReportPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <Heading as="h1" size="xl">
            Submit Crowd Observation
          </Heading>
          <Text variant="muted" className="mt-1">
            Fast commuter reporting with idempotent submission, time-decayed aggregation, and strict
            demo isolation.
          </Text>
        </div>
        <FastReportWorkflow />
      </div>
    </AppShell>
  );
}
