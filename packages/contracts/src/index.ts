import { z } from "zod";

export const RailwayLineSchema = z.enum(["WR", "CR", "HR", "TH"]);
export const CrowdLevelSchema = z.enum(["low", "moderate", "high", "severe", "unknown"]);
export const CoachCategorySchema = z.enum([
  "general",
  "ladies",
  "first_class",
  "divyangjan",
  "luggage",
]);

export const DataSourceSchema = z.enum([
  "demo_simulation",
  "commuter_report",
  "ai_visible_estimate",
]);

export const CoachObservationSchema = z.object({
  coachNumber: z.number().int().min(1).max(15),
  category: CoachCategorySchema,
  crowdLevel: CrowdLevelSchema,
  /**
   * 0-100 comparative density index, or null when unknown.
   * For image-based estimates, reflects visible doorway/platform passenger density only.
   */
  densityScore: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(1),
  visiblePersonEstimate: z.number().int().min(0).nullable(),
  source: DataSourceSchema,
  updatedAtIso: z.string().datetime(),
});

export const TrainRadarSnapshotSchema = z.object({
  trainId: z.string().min(1),
  trainCode: z.string().min(1),
  line: RailwayLineSchema,
  serviceType: z.enum(["Fast", "Slow", "Semi-Fast"]),
  direction: z.enum(["UP", "DOWN"]),
  originCode: z.string().min(2),
  destinationCode: z.string().min(2),
  nextStationCode: z.string().min(2),
  etaMinutes: z.number().int().min(0).max(120),
  platform: z.number().int().min(1).max(20),
  isDemoData: z.boolean(),
  coaches: z.array(CoachObservationSchema).min(1).max(15),
  recommendedCoachNumbers: z.array(z.number().int().min(1).max(15)),
  methodologyNote: z.string().min(1),
});

export type CoachObservation = z.infer<typeof CoachObservationSchema>;
export type TrainRadarSnapshot = z.infer<typeof TrainRadarSnapshotSchema>;
export type DataSource = z.infer<typeof DataSourceSchema>;

export const ApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "RATE_LIMITED",
  "CONFLICT",
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
]);

export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export interface ApiMeta {
  requestId: string;
  timestampIso: string;
  isDemoData?: boolean;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorDetail;
  meta: ApiMeta;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export const HealthStatusSchema = z.object({
  service: z.string(),
  status: z.enum(["healthy", "degraded"]),
  version: z.string(),
  region: z.string(),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

