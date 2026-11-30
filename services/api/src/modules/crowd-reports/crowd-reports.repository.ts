import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import type {
  AggregatedCoachSnapshot,
  CommuterReportSummary,
  ManualCrowdReportInput,
  RailwayLineSchema,
} from "@railpulse/contracts";
import type { z } from "zod";
import { getApiEnv } from "../../config/env";
import {
  aggregateCoachObservations,
  type IndividualCrowdObservation,
} from "./aggregation-engine";

export interface CrowdReportRecord extends CommuterReportSummary {
  platformZone?: number;
  reportMode: "manual" | "ai_assisted";
  isSimulated: boolean;
  sessionId?: string;
  imageQualityScore?: number;
  ttlEpoch: number;
}

export interface SubmitReportResult {
  report: CrowdReportRecord;
  aggregatedSnapshot: AggregatedCoachSnapshot;
  deduplicated: boolean;
}

export interface CrowdReportsRepository {
  saveObservationAndAggregate(params: {
    input: ManualCrowdReportInput;
    idempotencyKey?: string | null;
  }): Promise<SubmitReportResult>;
  listObservations(filter: {
    line?: z.infer<typeof RailwayLineSchema>;
    stationCode?: string;
    includeSimulated?: boolean;
  }): Promise<CrowdReportRecord[]>;
  getAggregatedSnapshot(
    trainCode: string,
    coachNumber: number,
    includeSimulated?: boolean,
  ): Promise<AggregatedCoachSnapshot | null>;
}

const REPORT_TTL_SECONDS = 6 * 60 * 60; // 6 hours
const SESSION_COOLDOWN_MS = 30_000;

function buildRecordFromInput(input: ManualCrowdReportInput): CrowdReportRecord {
  const nowMs = Date.now();
  const observedAtIso = input.observedAtIso ?? new Date(nowMs).toISOString();
  const isSimulated = Boolean(input.isSimulated);
  const source: CommuterReportSummary["source"] = isSimulated
    ? "demo_simulation"
    : input.reportMode === "ai_assisted"
      ? "ai_visible_estimate"
      : "commuter_report";

  const baseConfidence =
    source === "ai_visible_estimate"
      ? Number((0.88 * (input.imageQualityScore ?? 0.85)).toFixed(3))
      : 0.78;

  return {
    reportId: `rep-${randomUUID().slice(0, 8)}`,
    line: input.line,
    stationCode: input.stationCode,
    trainCode: input.trainCode,
    coachNumber: input.coachNumber,
    ...(input.platformZone !== undefined ? { platformZone: input.platformZone } : {}),
    crowdLevel: input.crowdLevel,
    reportMode: input.reportMode,
    source,
    confidence: baseConfidence,
    ...(input.imageQualityScore !== undefined
      ? { imageQualityScore: input.imageQualityScore }
      : {}),
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.note ? { note: input.note } : {}),
    isSimulated,
    reportedAtIso: observedAtIso,
    ttlEpoch: Math.floor(nowMs / 1000) + REPORT_TTL_SECONDS,
  };
}

function toIndividualObservation(rec: CrowdReportRecord): IndividualCrowdObservation {
  return {
    reportId: rec.reportId,
    trainCode: rec.trainCode,
    coachNumber: rec.coachNumber,
    crowdLevel: rec.crowdLevel === "unknown" ? "moderate" : rec.crowdLevel,
    source: rec.source,
    ...(rec.imageQualityScore !== undefined
      ? { imageQualityScore: rec.imageQualityScore }
      : {}),
    observedAtIso: rec.reportedAtIso,
    isSimulated: rec.isSimulated,
  };
}

export class InMemoryCrowdReportsRepository implements CrowdReportsRepository {
  private readonly observations: CrowdReportRecord[] = [];
  private readonly snapshots = new Map<string, AggregatedCoachSnapshot>();
  private readonly idempotencyMap = new Map<string, SubmitReportResult>();

  public async saveObservationAndAggregate(params: {
    input: ManualCrowdReportInput;
    idempotencyKey?: string | null;
  }): Promise<SubmitReportResult> {
    const { input, idempotencyKey } = params;

    if (idempotencyKey) {
      const existing = this.idempotencyMap.get(idempotencyKey);
      if (existing) {
        return { ...existing, deduplicated: true };
      }
    }

    // Session cooldown deduplication (prevents rapid duplicate spam)
    if (input.sessionId) {
      const nowMs = Date.now();
      const recentFromSession = this.observations.find(
        (obs) =>
          obs.sessionId === input.sessionId &&
          obs.trainCode === input.trainCode &&
          obs.coachNumber === input.coachNumber &&
          nowMs - Date.parse(obs.reportedAtIso) < SESSION_COOLDOWN_MS,
      );
      if (recentFromSession) {
        const snapshot =
          this.snapshots.get(
            `${input.isSimulated ? "SIM" : "LIVE"}#${input.trainCode}#${input.coachNumber}`,
          ) ??
          aggregateCoachObservations(
            this.observations
              .filter(
                (o) =>
                  o.trainCode === input.trainCode &&
                  o.coachNumber === input.coachNumber,
              )
              .map(toIndividualObservation),
            {
              trainCode: input.trainCode,
              coachNumber: input.coachNumber,
              includeSimulated: Boolean(input.isSimulated),
            },
          );
        return {
          report: recentFromSession,
          aggregatedSnapshot: snapshot,
          deduplicated: true,
        };
      }
    }

    const record = buildRecordFromInput(input);
    this.observations.unshift(record);
    if (this.observations.length > 200) this.observations.pop();

    const matching = this.observations
      .filter(
        (o) => o.trainCode === input.trainCode && o.coachNumber === input.coachNumber,
      )
      .map(toIndividualObservation);

    const aggregatedSnapshot = aggregateCoachObservations(matching, {
      trainCode: input.trainCode,
      coachNumber: input.coachNumber,
      includeSimulated: record.isSimulated,
    });

    const snapKey = `${record.isSimulated ? "SIM" : "LIVE"}#${input.trainCode}#${input.coachNumber}`;
    this.snapshots.set(snapKey, aggregatedSnapshot);

    const result: SubmitReportResult = {
      report: record,
      aggregatedSnapshot,
      deduplicated: false,
    };

    if (idempotencyKey) {
      this.idempotencyMap.set(idempotencyKey, result);
    }

    return result;
  }

  public async listObservations(filter: {
    line?: z.infer<typeof RailwayLineSchema>;
    stationCode?: string;
    includeSimulated?: boolean;
  }): Promise<CrowdReportRecord[]> {
    return this.observations.filter((r) => {
      if (filter.includeSimulated !== undefined && r.isSimulated !== filter.includeSimulated) {
        return false;
      }
      if (filter.line && r.line !== filter.line) return false;
      if (filter.stationCode && r.stationCode !== filter.stationCode) return false;
      return true;
    });
  }

  public async getAggregatedSnapshot(
    trainCode: string,
    coachNumber: number,
    includeSimulated = false,
  ): Promise<AggregatedCoachSnapshot | null> {
    const snapKey = `${includeSimulated ? "SIM" : "LIVE"}#${trainCode}#${coachNumber}`;
    return this.snapshots.get(snapKey) ?? null;
  }
}

export class DynamoDbCrowdReportsRepository implements CrowdReportsRepository {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly reportsTable: string,
    private readonly occupancyTable: string,
    private readonly idempotencyTable: string,
    region = getApiEnv().AWS_REGION,
  ) {
    this.docClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
  }

  public async saveObservationAndAggregate(params: {
    input: ManualCrowdReportInput;
    idempotencyKey?: string | null;
  }): Promise<SubmitReportResult> {
    const { input, idempotencyKey } = params;
    const record = buildRecordFromInput(input);

    // 1. Conditional write to IdempotencyTable if Idempotency-Key provided
    if (idempotencyKey) {
      try {
        await this.docClient.send(
          new PutCommand({
            TableName: this.idempotencyTable,
            Item: {
              idempotencyKey: `report:${idempotencyKey}`,
              reportId: record.reportId,
              ttlEpoch: Math.floor(Date.now() / 1000) + 3600,
            },
            ConditionExpression: "attribute_not_exists(idempotencyKey)",
          }),
        );
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "ConditionalCheckFailedException"
        ) {
          const existingSnap = await this.getAggregatedSnapshot(
            input.trainCode,
            input.coachNumber,
            record.isSimulated,
          );
          return {
            report: record,
            aggregatedSnapshot:
              existingSnap ??
              aggregateCoachObservations([toIndividualObservation(record)], {
                trainCode: input.trainCode,
                coachNumber: input.coachNumber,
                includeSimulated: record.isSimulated,
              }),
            deduplicated: true,
          };
        }
        throw err;
      }
    }

    // 2. Conditional write of individual observation to CrowdReportsTable
    const pk = `${record.isSimulated ? "SIM" : "LIVE"}#STATION#${record.stationCode}`;
    const sk = `OBS#${record.reportedAtIso}#${record.reportId}`;
    await this.docClient.send(
      new PutCommand({
        TableName: this.reportsTable,
        Item: { pk, sk, ...record },
        ConditionExpression: "attribute_not_exists(pk) AND attribute_not_exists(sk)",
      }),
    );

    // 3. Query recent observations for this train & recalculate aggregated snapshot
    const recentRes = await this.docClient.send(
      new QueryCommand({
        TableName: this.reportsTable,
        IndexName: "byTrainUpdated",
        KeyConditionExpression: "trainCode = :tc",
        ExpressionAttributeValues: { ":tc": record.trainCode },
        ScanIndexForward: false,
        Limit: 25,
      }),
    );

    const matching = ((recentRes.Items ?? []) as CrowdReportRecord[])
      .filter((item) => item.coachNumber === record.coachNumber)
      .map(toIndividualObservation);

    const aggregatedSnapshot = aggregateCoachObservations(matching, {
      trainCode: record.trainCode,
      coachNumber: record.coachNumber,
      includeSimulated: record.isSimulated,
    });

    // 4. Persist recalculated aggregated coach snapshot separately in CoachOccupancyTable
    await this.docClient.send(
      new PutCommand({
        TableName: this.occupancyTable,
        Item: {
          pk: `TRAIN#${record.trainCode}`,
          sk: `COACH#${String(record.coachNumber).padStart(2, "0")}`,
          ...aggregatedSnapshot,
          ttlEpoch: Math.floor(Date.parse(aggregatedSnapshot.expiresAtIso) / 1000),
        },
      }),
    );

    return {
      report: record,
      aggregatedSnapshot,
      deduplicated: false,
    };
  }

  public async listObservations(filter: {
    line?: z.infer<typeof RailwayLineSchema>;
    stationCode?: string;
    includeSimulated?: boolean;
  }): Promise<CrowdReportRecord[]> {
    if (!filter.stationCode) return [];
    const prefix = filter.includeSimulated ? "SIM" : "LIVE";
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.reportsTable,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": `${prefix}#STATION#${filter.stationCode}` },
        ScanIndexForward: false,
        Limit: 25,
      }),
    );
    return (res.Items ?? []) as CrowdReportRecord[];
  }

  public async getAggregatedSnapshot(
    trainCode: string,
    coachNumber: number,
    includeSimulated = false,
  ): Promise<AggregatedCoachSnapshot | null> {
    const res = await this.docClient.send(
      new QueryCommand({
        TableName: this.occupancyTable,
        KeyConditionExpression: "pk = :pk AND sk = :sk",
        ExpressionAttributeValues: {
          ":pk": `${includeSimulated ? "SIM#" : ""}TRAIN#${trainCode}`,
          ":sk": `COACH#${String(coachNumber).padStart(2, "0")}`,
        },
      }),
    );
    return (res.Items?.[0] as AggregatedCoachSnapshot | undefined) ?? null;
  }
}

export const defaultCrowdReportsRepository = new InMemoryCrowdReportsRepository();
