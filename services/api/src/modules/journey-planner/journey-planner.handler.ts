import { JourneyPlanRequestSchema, type JourneyPlanResponse } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import type { IndividualCrowdObservation } from "../crowd-reports/aggregation-engine";
import { defaultCrowdReportsRepository } from "../crowd-reports/crowd-reports.repository";
import { planCrowdAwareJourneys } from "./journey-planner.engine";

export async function handlePlanJourney(
  ctx: ApiRequestContext,
  repo = defaultCrowdReportsRepository,
): Promise<HttpResponse<JourneyPlanResponse>> {
  return executeApiHandler(ctx, async () => {
    const request = parseWithSchema(JourneyPlanRequestSchema, ctx.body);
    const observationsByLineStation = new Map<string, readonly IndividualCrowdObservation[]>();

    if (!request.isSimulated) {
      const allObservations = await repo.listObservations({});
      for (const obs of allObservations) {
        if (obs.isSimulated || obs.crowdLevel === "unknown") continue;
        const normalized: IndividualCrowdObservation = {
          reportId: obs.reportId,
          trainCode: `${obs.line}-corridor`,
          coachNumber: 1,
          crowdLevel: obs.crowdLevel,
          source: obs.source === "ai_visible_estimate" ? "ai_visible_estimate" : "commuter_report",
          observedAtIso: obs.reportedAtIso,
          isSimulated: false,
        };
        const key = `${obs.line}:${obs.stationCode}`;
        const existing = observationsByLineStation.get(key) ?? [];
        observationsByLineStation.set(key, [...existing, normalized]);
      }
    }

    const plan = planCrowdAwareJourneys(request, observationsByLineStation);

    return {
      isDemoData: plan.isDemoData,
      data: plan,
    };
  });
}
