import {
  getCoachConfiguration,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import type { TrainRadarSnapshot } from "@railpulse/contracts";

    function buildDemoCoaches(
      line: RailwayLineId,
      scores: readonly (number | null)[],
      timestamp: string,
    ) {
      const layout = getCoachConfiguration(line, 12).coaches;
      return layout.map((slot, index) => {
        const score = scores[index] ?? null;
        const crowdLevel = scoreToCrowdLevel(score);
        return {
          coachNumber: slot.coachNumber,
          category: slot.category,
          crowdLevel,
          densityScore: score,
          confidence: score === null ? 0.15 : 0.84,
          visiblePersonEstimate: score === null ? null : Math.round(score * 0.42),
          source: "demo_simulation" as const,
          informationKind: "simulated" as const,
          reportCount: score === null ? 0 : (index % 4) + 1,
          updatedAtIso: timestamp,
        };
      });
    }

    export function getDemoSimulationTimestamp(offsetMinutes = 2): string {
      return new Date(Date.now() - offsetMinutes * 60_000).toISOString();
    }

    const DEMO_TIMESTAMP = getDemoSimulationTimestamp(2);

    export const DEMO_TRAIN_SNAPSHOTS: readonly TrainRadarSnapshot[] = [
      {
        trainId: "demo-wr-90412",
        trainCode: "WR-90412 FAST",
        line: "WR",
        serviceType: "Fast",
        direction: "DOWN",
        originCode: "CCG",
        destinationCode: "BVI",
        nextStationCode: "DR",
        etaMinutes: 3,
        platform: 4,
        isDemoData: true,
        coaches: buildDemoCoaches("WR", [42, 78, 55, 88, 61, 84, 72, 24, 52, 48, 28, 34], DEMO_TIMESTAMP),
        recommendedCoachNumbers: [11, 8, 10],
        methodologyNote:
          "Guest Demonstration Dataset: simulated 12-coach density profile for UI evaluation only.",
      },
      {
        trainId: "demo-cr-95108",
        trainCode: "CR-95108 SLOW",
        line: "CR",
        serviceType: "Slow",
        direction: "DOWN",
        originCode: "CSMT",
        destinationCode: "TNA",
        nextStationCode: "DR",
        etaMinutes: 5,
        platform: 1,
        isDemoData: true,
        coaches: buildDemoCoaches("CR", [68, 91, 64, 86, 58, 79, 66, 30, 50, 52, 31, 40], DEMO_TIMESTAMP),
        recommendedCoachNumbers: [11, 8, 9],
        methodologyNote:
          "Guest Demonstration Dataset: simulated 12-coach density profile for UI evaluation only.",
      },
      {
        trainId: "demo-hr-98204",
        trainCode: "HR-98204 SLOW",
        line: "HR",
        serviceType: "Slow",
        direction: "DOWN",
        originCode: "CSMT",
        destinationCode: "VSH",
        nextStationCode: "CLA",
        etaMinutes: 4,
        platform: 7,
        isDemoData: true,
        coaches: buildDemoCoaches("HR", [25, 44, 38, 62, 31, 55, 49, 18, 28, 35, 22, null], DEMO_TIMESTAMP),
        recommendedCoachNumbers: [11, 8, 2],
        methodologyNote:
          "Guest Demonstration Dataset: simulated 12-coach density profile for UI evaluation only.",
      },
      {
        trainId: "demo-th-99102",
        trainCode: "TH-99102 SLOW",
        line: "TH",
        serviceType: "Slow",
        direction: "UP",
        originCode: "VSH",
        destinationCode: "TNA",
        nextStationCode: "TNA",
        etaMinutes: 6,
        platform: 9,
        isDemoData: true,
        coaches: buildDemoCoaches("TH", [20, 35, 32, 48, 29, 41, 37, 15, 24, 30, 19, 22], DEMO_TIMESTAMP),
        recommendedCoachNumbers: [11, 8, 2],
        methodologyNote:
          "Guest Demonstration Dataset: simulated 12-coach density profile for UI evaluation only.",
      },
    ];

    export function getDemoSnapshotByLine(line: RailwayLineId): TrainRadarSnapshot | undefined {
      return DEMO_TRAIN_SNAPSHOTS.find((item) => item.line === line) ?? DEMO_TRAIN_SNAPSHOTS[0];
    }
