import { randomUUID } from "node:crypto";
import {
  DetectLabelsCommand,
  RekognitionClient,
  type Label,
} from "@aws-sdk/client-rekognition";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { scoreToCrowdLevel } from "@railpulse/constants";
import {
  RailwayLineSchema,
  ScannerAnalyzeRequestSchema,
  ScannerUploadRequestSchema,
  type AiScanResult,
  type ScannerAnalysisResponse,
  type ScannerUploadResponse,
} from "@railpulse/contracts";
import { getApiEnv } from "../../config/env";
import { AppError } from "../../errors/app-error";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import {
  defaultIdempotencyStore,
  extractIdempotencyKey,
  type IdempotencyStore,
} from "../../core/idempotency";
import { parseWithSchema } from "../../core/validation";
import { evaluateDoorwayCrowd } from "./crowd-heuristic";
import { validateAndSanitizeImage } from "./image-sanitizer";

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

export interface ScannerAwsDeps {
  createPresignedPutUrl: (params: {
    bucket: string;
    key: string;
    contentType: string;
    expiresInSeconds: number;
  }) => Promise<string>;
  getObjectBytes: (bucket: string, key: string) => Promise<Uint8Array>;
  deleteObject: (bucket: string, key: string) => Promise<void>;
  detectLabels: (bytes: Uint8Array) => Promise<Label[]>;
}

function createDefaultAwsDeps(): ScannerAwsDeps {
  const env = getApiEnv();
  const s3 = new S3Client({ region: env.AWS_REGION });
  const rekognition = new RekognitionClient({ region: env.AWS_REGION });

  return {
    createPresignedPutUrl: async ({ bucket, key, contentType, expiresInSeconds }) => {
      const cmd = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
      });
      return getSignedUrl(s3, cmd, { expiresIn: expiresInSeconds });
    },
    getObjectBytes: async (bucket, key) => {
      const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!res.Body) {
        throw new AppError("NOT_FOUND", "Uploaded image object was not found in S3.", 404);
      }
      return res.Body.transformToByteArray();
    },
    deleteObject: async (bucket, key) => {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
    detectLabels: async (bytes) => {
      // Strictly GENERAL_LABELS only — never facial recognition or identity matching.
      const res = await rekognition.send(
        new DetectLabelsCommand({
          Image: { Bytes: bytes },
          MaxLabels: 30,
          MinConfidence: 50,
          Features: ["GENERAL_LABELS"],
        }),
      );
      return res.Labels ?? [];
    },
  };
}

function getScannerBucketOrThrow(): string {
  const bucket = getApiEnv().S3_SCANNER_BUCKET ?? process.env.S3_SCANNER_BUCKET;
  if (!bucket) {
    throw new AppError(
      "SERVICE_UNAVAILABLE",
      "AWS S3 scanner bucket (S3_SCANNER_BUCKET) is not configured in this environment.",
      503,
    );
  }
  return bucket;
}

export async function handleCreateScannerUploadUrl(
  ctx: ApiRequestContext,
  deps?: ScannerAwsDeps,
): Promise<HttpResponse<ScannerUploadResponse>> {
  return executeApiHandler(ctx, async () => {
    const input = parseWithSchema(ScannerUploadRequestSchema, ctx.body, "scanner upload");
    const bucket = getScannerBucketOrThrow();
    const scanId = `scan-${randomUUID().slice(0, 12)}`;
    const ext = input.contentType === "image/png" ? "png" : "jpg";
    const s3ObjectKey = `scanner/${input.sessionId}/${scanId}.${ext}`;
    const expiresInSeconds = 120;

    const aws = deps ?? createDefaultAwsDeps();
    let uploadUrl: string;
    try {
      uploadUrl = await aws.createPresignedPutUrl({
        bucket,
        key: s3ObjectKey,
        contentType: input.contentType,
        expiresInSeconds,
      });
    } catch (err) {
      throw new AppError(
        "SERVICE_UNAVAILABLE",
        err instanceof Error ? err.message : "Failed to generate S3 upload URL.",
        503,
      );
    }

    return {
      statusCode: 201,
      data: {
        scanId,
        uploadUrl,
        s3ObjectKey,
        expiresInSeconds,
        maxBytes: 5 * 1024 * 1024,
      },
    };
  });
}

export async function handleAnalyzeScannerImage(
  ctx: ApiRequestContext,
  deps?: ScannerAwsDeps,
  idempotencyStore: IdempotencyStore = defaultIdempotencyStore,
): Promise<HttpResponse<ScannerAnalysisResponse>> {
  return executeApiHandler(ctx, async () => {
    const input = parseWithSchema(ScannerAnalyzeRequestSchema, ctx.body, "scanner analyze");
    const expectedPrefix = `scanner/${input.sessionId}/`;
    if (!input.s3ObjectKey.startsWith(expectedPrefix) || input.s3ObjectKey.includes("..")) {
      throw new AppError(
        "FORBIDDEN",
        "Uploaded S3 object does not belong to the requesting session.",
        403,
      );
    }

    const idempotencyKey = extractIdempotencyKey(ctx.headers);
    if (idempotencyKey) {
      const cached = await idempotencyStore.get<ScannerAnalysisResponse>(
        `analyze:${input.sessionId}:${idempotencyKey}`,
      );
      if (cached) {
        return { statusCode: 200, data: cached.response };
      }
    }

    const bucket = getScannerBucketOrThrow();
    const aws = deps ?? createDefaultAwsDeps();
    const scanId = input.s3ObjectKey.split("/").pop()?.split(".")[0] ?? `scan-${randomUUID().slice(0, 8)}`;

    let rawBytes: Uint8Array;
    let labels: Label[] = [];
    let frameDeleted = false;

    try {
      rawBytes = await aws.getObjectBytes(bucket, input.s3ObjectKey);
      const validated = validateAndSanitizeImage(rawBytes);

      try {
        labels = await aws.detectLabels(validated.sanitizedBytes);
      } catch (err) {
        throw new AppError(
          "SERVICE_UNAVAILABLE",
          err instanceof Error
            ? `Amazon Rekognition unavailable: ${err.message}`
            : "Amazon Rekognition service unavailable.",
          503,
        );
      }

      const result = evaluateDoorwayCrowd({
        scanId,
        coachNumber: input.coachNumber,
        labels,
        imageWidth: validated.width,
        imageHeight: validated.height,
        frameDeleted: true,
        isSampleDemo: false,
      });

      if (idempotencyKey) {
        await idempotencyStore.put(
          `analyze:${input.sessionId}:${idempotencyKey}`,
          result,
          1800,
        );
      }

      return {
        statusCode: 200,
        data: result,
        isDemoData: false,
      };
    } finally {
      try {
        await aws.deleteObject(bucket, input.s3ObjectKey);
        frameDeleted = true;
      } catch {
        frameDeleted = false;
      }
      void frameDeleted;
    }
  });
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
