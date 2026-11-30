import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import {
  CoachObservationSchema,
  type CoachObservation,
  type TrainRadarSnapshot,
} from "@railpulse/contracts";
import { getApiEnv } from "../../config/env";

export const DEFAULT_OBSERVATION_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Ensures expired observations never appear as current crowd status.
 */
export function filterExpiredObservations(
  coaches: readonly CoachObservation[],
  nowMs = Date.now(),
  maxAgeMs = DEFAULT_OBSERVATION_MAX_AGE_MS,
): CoachObservation[] {
  return coaches.map((coach) => {
    const expiresAtMs = coach.expiresAtIso ? Date.parse(coach.expiresAtIso) : NaN;
    const updatedAtMs = Date.parse(coach.updatedAtIso);

    const expiredByTimestamp = !Number.isNaN(expiresAtMs) && expiresAtMs <= nowMs;
    const expiredByAge =
      coach.source !== "demo_simulation" &&
      coach.informationKind !== "simulated" &&
      !Number.isNaN(updatedAtMs) &&
      nowMs - updatedAtMs > maxAgeMs;

    if (expiredByTimestamp || expiredByAge) {
      return {
        ...coach,
        crowdLevel: "unknown",
        densityScore: null,
        visiblePersonEstimate: null,
        confidence: 0,
        reportCount: 0,
      };
    }

    return coach;
  });
}

export interface CoachOccupancyRepository {
  getTrainSnapshot(trainId: string): Promise<TrainRadarSnapshot | null>;
}

export class DynamoDbCoachOccupancyRepository implements CoachOccupancyRepository {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    region = getApiEnv().AWS_REGION,
  ) {
    const client = new DynamoDBClient({ region });
    this.docClient = DynamoDBDocumentClient.from(client);
  }

  public async getTrainSnapshot(trainId: string): Promise<TrainRadarSnapshot | null> {
    const nowMs = Date.now();
    const nowEpoch = Math.floor(nowMs / 1000);

    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: "pk = :pk",
        FilterExpression: "attribute_not_exists(ttlEpoch) OR ttlEpoch > :nowEpoch",
        ExpressionAttributeValues: {
          ":pk": `TRAIN#${trainId}`,
          ":nowEpoch": nowEpoch,
        },
      }),
    );

    if (!res.Items || res.Items.length === 0) {
      return null;
    }

    const metaItem = res.Items.find((i) => i.sk === "META");
    const coachItems = res.Items.filter((i) => typeof i.sk === "string" && i.sk.startsWith("COACH#"));

    const parsedCoaches: CoachObservation[] = [];
    for (const item of coachItems) {
      const parsed = CoachObservationSchema.safeParse(item);
      if (parsed.success) {
        parsedCoaches.push(parsed.data);
      }
    }

    if (parsedCoaches.length === 0) {
      return null;
    }

    const activeCoaches = filterExpiredObservations(
      parsedCoaches.sort((a, b) => a.coachNumber - b.coachNumber),
      nowMs,
    );

    const recommendedCoachNumbers = activeCoaches
      .filter((c) => c.densityScore !== null && c.crowdLevel !== "unknown")
      .sort((a, b) => (a.densityScore ?? 100) - (b.densityScore ?? 100))
      .slice(0, 3)
      .map((c) => c.coachNumber);

    return {
      trainId,
      trainCode: String(metaItem?.trainCode ?? trainId),
      line: (metaItem?.line as TrainRadarSnapshot["line"]) ?? "WR",
      serviceType: (metaItem?.serviceType as TrainRadarSnapshot["serviceType"]) ?? "Fast",
      direction: (metaItem?.direction as TrainRadarSnapshot["direction"]) ?? "DOWN",
      originCode: String(metaItem?.originCode ?? "CCG"),
      destinationCode: String(metaItem?.destinationCode ?? "BVI"),
      nextStationCode: String(metaItem?.nextStationCode ?? "DR"),
      etaMinutes: Number(metaItem?.etaMinutes ?? 4),
      platform: Number(metaItem?.platform ?? 4),
      isDemoData: false,
      coaches: activeCoaches,
      recommendedCoachNumbers,
      methodologyNote:
        "Live DynamoDB coach snapshot with automatic TTL expiry filtering. Doorway estimates never claim full interior occupancy.",
    };
  }
}
