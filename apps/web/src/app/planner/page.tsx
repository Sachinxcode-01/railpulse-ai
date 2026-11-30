import { AppShell } from "@/components/navigation/app-shell";
import { JourneyPlannerWorkflow } from "@/features/journey-planner/journey-planner-workflow";

export default function JourneyPlannerPage() {
  return (
    <AppShell>
      <JourneyPlannerWorkflow />
    </AppShell>
  );
}
