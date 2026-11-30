import { z } from "zod";
import { scoreToCrowdLevel } from "@railpulse/constants";
import { RailwayLineSchema, type AiScanResult } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import {
  defaultIdempotencyStore,
  extractIdempotencyKey,
  type IdempotencyStore,
} from "../../core/idempotency";
import { parseWithSchema } from "../../core/validation";

export const AiScanRequestSchema = z.object({
  line: RailwayLineSchema,
  stationCode: z.string().min(2).max(10),
  coachNumber: z.number().int().min(1).max(15),
  s3ObjectKey: z.string().min(3).max(256).optional(),
});

export interface AiScanServiceResult extends AiScanResult {
  frameDeleted: boolean;
  privacyMode: "no_face_recognition_ephemeral_s3";
}

export function runMockDoorwayEstimate(
  input: z.infer<typeof AiScanRequestSchema>,
): AiScanServiceResult {
  const baselineByCoach: Record<number, { persons: number; score: number }> = {
    2: { persons: 24, score: 86 },
    4: { persons: 21, score: 78 },
    8: { persons: 6, score: 24 },
    11: { persons: 7, score: 28 },
  };
  const sample = baselineByCoach[input.coachNumber] ?? { persons: 12, score: 48 };

  return {
    coachNumber: input.coachNumber,
    visiblePersonEstimate: sample.persons,
    densityScore: sample.score,
    crowdLevel: scoreToCrowdLevel(sample.score),
    confidence: 0.85,
    isDemoData: true,
    scopeNote:
      "Mock Adapter: Visible doorway/platform passenger estimate only — never full interior coach occupancy.",
    scannedAtIso: new Date().toISOString(),
    frameDeleted: true,
    privacyMode: "no_face_recognition_ephemeral_s3",
  };
}

export async function handleAiScanEstimate(
  ctx: ApiRequestContext,
  idempotencyStore: IdempotencyStore = defaultIdempotencyStore,
): Promise<HttpResponse<AiScanServiceResult>> {
  return executeApiHandler(ctx, async () => {
    const input = parseWithSchema(AiScanRequestSchema, ctx.body, "AI doorway scan");
    const idempotencyKey = extractIdempotencyKey(ctx.headers);

    if (idempotencyKey) {
      const cached = await idempotencyStore.get<AiScanServiceResult>(
        `scan:${idempotencyKey}`,
      );
      if (cached) {
        return {
          statusCode: 200,
          data: cached.response,
          isDemoData: cached.response.isDemoData,
        };
      }
    }

    const result = runMockDoorwayEstimate(input);
    if (idempotencyKey) {
      await idempotencyStore.put(`scan:${idempotencyKey}`, result, 1800);
    }

    return {
      statusCode: 200,
      data: result,
      isDemoData: result.isDemoData,
    };
  });
}
