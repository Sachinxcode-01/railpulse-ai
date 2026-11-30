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

export const InformationKindSchema = z.enum(["observed", "predicted", "simulated"]);
export type InformationKind = z.infer<typeof InformationKindSchema>;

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
  informationKind: InformationKindSchema.default("simulated"),
  reportCount: z.number().int().min(0).default(0),
  updatedAtIso: z.string().datetime(),
  expiresAtIso: z.string().datetime().optional(),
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

export const ServiceTypeSchema = z.enum(["Fast", "Slow", "Semi-Fast"]);
export const DirectionSchema = z.enum(["UP", "DOWN"]);
export const DataSourceModeSchema = z.enum(["live_aws", "demo_adapter", "unconnected"]);

export type ServiceType = z.infer<typeof ServiceTypeSchema>;
export type Direction = z.infer<typeof DirectionSchema>;
export type DataSourceMode = z.infer<typeof DataSourceModeSchema>;

export const CommuterReportSummarySchema = z.object({
  reportId: z.string().min(1),
  line: RailwayLineSchema,
  stationCode: z.string().min(2),
  trainCode: z.string().min(1),
  coachNumber: z.number().int().min(1).max(15),
  crowdLevel: CrowdLevelSchema,
  source: DataSourceSchema,
  confidence: z.number().min(0).max(1),
  note: z.string().max(160).optional(),
  reportedAtIso: z.string().datetime(),
});

export const UpcomingTrainEstimateSchema = z.object({
  trainId: z.string().min(1),
  trainCode: z.string().min(1),
  serviceType: ServiceTypeSchema,
  direction: DirectionSchema,
  destinationCode: z.string().min(2),
  platform: z.number().int().min(1).max(20),
  etaMinutes: z.number().int().min(0).max(120),
  overallCrowdLevel: CrowdLevelSchema,
  overallConfidence: z.number().min(0).max(1),
  recommendedCoachNumbers: z.array(z.number().int().min(1).max(15)),
  isDemoData: z.boolean(),
});

export const PlatformCongestionZoneSchema = z.object({
  zoneNumber: z.number().int().min(1).max(15),
  crowdLevel: CrowdLevelSchema,
  densityScore: z.number().min(0).max(100).nullable(),
  hasFobAccess: z.boolean(),
  reportCount: z.number().int().min(0).default(0),
  confidence: z.number().min(0).max(1).default(0),
  updatedAtIso: z.string().datetime().optional(),
  informationKind: InformationKindSchema.default("simulated"),
});

export const StationWideReliabilitySchema = z.enum([
  "none",
  "partial_single_zone",
  "sparse",
  "multi_zone",
]);

export const PlatformHeatmapResponseSchema = z.object({
  stationCode: z.string().min(2),
  line: RailwayLineSchema,
  zoneCount: z.union([z.literal(9), z.literal(12), z.literal(15)]),
  observedZoneCount: z.number().int().min(0),
  coverageRatio: z.number().min(0).max(1),
  stationWideReliability: StationWideReliabilitySchema,
  isSchematicDiagram: z.literal(true),
  isDemoData: z.boolean(),
  zones: z.array(PlatformCongestionZoneSchema),
  updatedAtIso: z.string().datetime(),
  methodologyNote: z.string().min(1),
});

export type PlatformHeatmapResponse = z.infer<typeof PlatformHeatmapResponseSchema>;

export const StationDashboardResponseSchema = z.object({
  line: RailwayLineSchema,
  stationCode: z.string().min(2),
  direction: DirectionSchema,
  serviceType: ServiceTypeSchema,
  dataSourceMode: DataSourceModeSchema,
  activeTrain: TrainRadarSnapshotSchema.nullable(),
  upcomingTrains: z.array(UpcomingTrainEstimateSchema),
  platformZones: z.array(PlatformCongestionZoneSchema),
  recentReports: z.array(CommuterReportSummarySchema),
  safetyGuidance: z.array(z.string()),
  updatedAtIso: z.string().datetime(),
});

export const ManualCrowdReportInputSchema = z.object({
  line: RailwayLineSchema,
  stationCode: z.string().min(2).max(10),
  trainCode: z.string().min(1).max(64),
  coachNumber: z.number().int().min(1).max(15),
  platformZone: z.number().int().min(1).max(15).optional(),
  crowdLevel: CrowdLevelSchema.exclude(["unknown"]),
  reportMode: z.enum(["manual", "ai_assisted"]).default("manual"),
  observedAtIso: z.string().datetime().optional(),
  aiScanId: z.string().min(1).max(128).optional(),
  imageQualityScore: z.number().min(0).max(1).optional(),
  visiblePersonEstimate: z.number().int().min(0).optional(),
  sessionId: z.string().min(8).max(128).optional(),
  isSimulated: z.boolean().default(false),
  note: z.string().max(160).optional(),
});

export const AggregatedCoachSnapshotSchema = z.object({
  trainCode: z.string().min(1),
  coachNumber: z.number().int().min(1).max(15),
  crowdLevel: CrowdLevelSchema,
  densityScore: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(1),
  observationCount: z.number().int().min(0),
  informationKind: InformationKindSchema,
  isDemoData: z.boolean(),
  updatedAtIso: z.string().datetime(),
  expiresAtIso: z.string().datetime(),
});

export type AggregatedCoachSnapshot = z.infer<typeof AggregatedCoachSnapshotSchema>;

export const AiScanResultSchema = z.object({
  coachNumber: z.number().int().min(1).max(15),
  visiblePersonEstimate: z.number().int().min(0),
  densityScore: z.number().min(0).max(100),
  crowdLevel: CrowdLevelSchema,
  confidence: z.number().min(0).max(1),
  isDemoData: z.boolean(),
  scopeNote: z.string().min(1),
  scannedAtIso: z.string().datetime(),
});

export type CommuterReportSummary = z.infer<typeof CommuterReportSummarySchema>;
export type UpcomingTrainEstimate = z.infer<typeof UpcomingTrainEstimateSchema>;
export type PlatformCongestionZone = z.infer<typeof PlatformCongestionZoneSchema>;
export type StationDashboardResponse = z.infer<typeof StationDashboardResponseSchema>;
export type ManualCrowdReportInput = z.infer<typeof ManualCrowdReportInputSchema>;
export type AiScanResult = z.infer<typeof AiScanResultSchema>;

export const RakeLengthSchema = z.union([z.literal(9), z.literal(12), z.literal(15)]);

export const CoachSlotSchema = z.object({
  coachNumber: z.number().int().min(1).max(15),
  category: CoachCategorySchema,
  positionLabel: z.enum(["Front", "Middle", "Rear"]),
  accessible: z.boolean(),
});

export const CoachConfigurationSchema = z.object({
  id: z.string().min(1),
  rakeLength: RakeLengthSchema,
  line: RailwayLineSchema,
  coaches: z.array(CoachSlotSchema).min(9).max(15),
  isIllustrative: z.literal(true),
});

export const CorridorRouteSchema = z.object({
  line: RailwayLineSchema,
  name: z.string().min(1),
  direction: DirectionSchema,
  stationCodes: z.array(z.string().min(2)).min(2),
  coverageTier: z.enum(["primary", "expanded"]),
});

export const PlatformZoneDefinitionSchema = z.object({
  zoneNumber: z.number().int().min(1).max(15),
  hasFobAccess: z.boolean(),
  landmarkHint: z.string().min(1),
});

export const IllustrativeDepartureSchema = z.object({
  departureId: z.string().min(1),
  line: RailwayLineSchema,
  stationCode: z.string().min(2),
  direction: DirectionSchema,
  serviceType: ServiceTypeSchema,
  destinationCode: z.string().min(2),
  rakeLength: RakeLengthSchema,
  illustrativeTimeLabel: z.string().min(1),
  illustrativePlatformLabel: z.string().min(1),
  isSimulatedSchedule: z.literal(true),
});

export type RakeLength = z.infer<typeof RakeLengthSchema>;
export type CoachSlot = z.infer<typeof CoachSlotSchema>;
export type CoachConfiguration = z.infer<typeof CoachConfigurationSchema>;
export type CorridorRoute = z.infer<typeof CorridorRouteSchema>;
export type PlatformZoneDefinition = z.infer<typeof PlatformZoneDefinitionSchema>;
export type IllustrativeDeparture = z.infer<typeof IllustrativeDepartureSchema>;

export const ScannerContentTypeSchema = z.enum(["image/jpeg", "image/png"]);

export const ScannerUploadRequestSchema = z.object({
  sessionId: z.string().min(8).max(128),
  line: RailwayLineSchema,
  stationCode: z.string().min(2).max(10),
  coachNumber: z.number().int().min(1).max(15),
  contentType: ScannerContentTypeSchema,
  fileSizeBytes: z.number().int().min(1).max(5 * 1024 * 1024),
});

export const ScannerUploadResponseSchema = z.object({
  scanId: z.string().min(1),
  uploadUrl: z.string().url(),
  s3ObjectKey: z.string().min(1),
  expiresInSeconds: z.number().int().min(30).max(300),
  maxBytes: z.number().int().positive(),
});

export const ScannerAnalyzeRequestSchema = z.object({
  sessionId: z.string().min(8).max(128),
  s3ObjectKey: z.string().min(5).max(512),
  line: RailwayLineSchema,
  stationCode: z.string().min(2).max(10),
  coachNumber: z.number().int().min(1).max(15),
});

export const DetectedPersonBoxSchema = z.object({
  left: z.number().min(0).max(1),
  top: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
});

export const ScannerQualityIssueSchema = z.enum([
  "dense_occlusion",
  "low_lighting",
  "poor_framing",
  "insufficient_quality",
  "low_resolution",
]);

export const ScannerAnalysisResponseSchema = z.object({
  scanId: z.string().min(1),
  coachNumber: z.number().int().min(1).max(15),
  visiblePersonCount: z.number().int().min(0),
  densityScore: z.number().min(0).max(100).nullable(),
  crowdLevel: CrowdLevelSchema,
  objectDetectionConfidence: z.number().min(0).max(1),
  crowdEstimationConfidence: z.number().min(0).max(1),
  boundingBoxes: z.array(DetectedPersonBoxSchema),
  qualityAssessment: z.object({
    status: z.enum(["good", "degraded", "inadequate"]),
    issues: z.array(ScannerQualityIssueSchema),
    notes: z.array(z.string()),
  }),
  heuristicMethodology: z.string().min(1),
  scopeDisclaimer: z.string().min(1),
  frameDeleted: z.boolean(),
  isSampleDemo: z.boolean(),
  scannedAtIso: z.string().datetime(),
});

export type ScannerUploadRequest = z.infer<typeof ScannerUploadRequestSchema>;
export type ScannerUploadResponse = z.infer<typeof ScannerUploadResponseSchema>;
export type ScannerAnalyzeRequest = z.infer<typeof ScannerAnalyzeRequestSchema>;
export type DetectedPersonBox = z.infer<typeof DetectedPersonBoxSchema>;
export type ScannerQualityIssue = z.infer<typeof ScannerQualityIssueSchema>;
export type ScannerAnalysisResponse = z.infer<typeof ScannerAnalysisResponseSchema>;

export const CoachRecommendationStatusSchema = z.enum([
  "recommended",
  "insufficient_data",
  "train_unavailable",
]);

export const CoachRecommendationItemSchema = z.object({
  coachNumber: z.number().int().min(1).max(15),
  category: CoachCategorySchema,
  crowdLevel: CrowdLevelSchema,
  densityScore: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(1),
  suitabilityScore: z.number().min(0).max(100),
  reasoning: z.array(z.string()),
  updatedAtIso: z.string().datetime(),
  informationKind: InformationKindSchema,
  isTieDistributed: z.boolean(),
});

export const CoachRecommendationsResponseSchema = z.object({
  trainId: z.string().min(1),
  trainCode: z.string().min(1),
  direction: DirectionSchema,
  eligibleCategory: CoachCategorySchema.optional(),
  status: CoachRecommendationStatusSchema,
  primaryRecommendation: CoachRecommendationItemSchema.nullable(),
  alternatives: z.array(CoachRecommendationItemSchema),
  lastUpdatedIso: z.string().datetime().nullable(),
  overallConfidence: z.number().min(0).max(1),
  dataLimitations: z.array(z.string()),
  safetyDisclaimer: z.string().min(1),
  scoringMethodology: z.string().min(1),
  isDemoData: z.boolean(),
});

export type CoachRecommendationStatus = z.infer<typeof CoachRecommendationStatusSchema>;
export type CoachRecommendationItem = z.infer<typeof CoachRecommendationItemSchema>;
export type CoachRecommendationsResponse = z.infer<typeof CoachRecommendationsResponseSchema>;

export const ForecastStatusSchema = z.enum([
  "forecast_ready",
  "insufficient_historical_data",
]);

export const ForecastEvaluationMetricsSchema = z.object({
  heldOutCount: z.number().int().min(0),
  mae: z.number().min(0).nullable(),
  rmse: z.number().min(0).nullable(),
  evaluationNote: z.string().min(1),
});

export const TrainForecastItemSchema = z.object({
  trainId: z.string().min(1),
  trainCode: z.string().min(1),
  serviceType: ServiceTypeSchema,
  direction: DirectionSchema,
  destinationCode: z.string().min(2),
  platform: z.number().int().min(1).max(20),
  etaMinutes: z.number().int().min(0).max(120),
  informationKind: InformationKindSchema,
  status: ForecastStatusSchema,
  estimatedCrowdLevel: CrowdLevelSchema,
  estimatedDensityScore: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(1),
  evidenceCount: z.number().int().min(0),
  minimumEvidenceRequired: z.number().int().positive(),
  factors: z.object({
    timeOfDayFactor: z.number(),
    dayOfWeekFactor: z.number(),
    recentTrendDelta: z.number(),
    routeBaselineScore: z.number(),
  }),
  isDemoData: z.boolean(),
});

export const StationForecastResponseSchema = z.object({
  stationCode: z.string().min(2),
  line: RailwayLineSchema,
  direction: DirectionSchema,
  serviceType: ServiceTypeSchema,
  status: ForecastStatusSchema,
  message: z.string().min(1),
  forecasts: z.array(TrainForecastItemSchema),
  evaluation: ForecastEvaluationMetricsSchema,
  statisticalMethodNote: z.string().min(1),
  isDemoData: z.boolean(),
  generatedAtIso: z.string().datetime(),
});

export type ForecastStatus = z.infer<typeof ForecastStatusSchema>;
export type ForecastEvaluationMetrics = z.infer<typeof ForecastEvaluationMetricsSchema>;
export type TrainForecastItem = z.infer<typeof TrainForecastItemSchema>;
export type StationForecastResponse = z.infer<typeof StationForecastResponseSchema>;

export const DeparturePeriodSchema = z.enum([
  "now",
  "morning_peak",
  "midday",
  "evening_peak",
  "late_night",
]);

export const TravelPreferenceSchema = z.enum([
  "balanced",
  "fastest",
  "less_crowded",
  "minimal_transfers",
  "accessible",
]);

export const JourneyComparisonModeSchema = z.enum([
  "fastest",
  "less_crowded",
  "balanced",
]);

export const JourneyPlanRequestSchema = z.object({
  originStationCode: z.string().min(2).max(10),
  destinationStationCode: z.string().min(2).max(10),
  departurePeriod: DeparturePeriodSchema.default("now"),
  preference: TravelPreferenceSchema.default("balanced"),
  eligibleCategories: z.array(CoachCategorySchema).min(1).default(["general"]),
  comparisonMode: JourneyComparisonModeSchema.default("balanced"),
  isSimulated: z.boolean().default(false),
});

export const JourneyAlternativeTrainOptionSchema = z.object({
  serviceType: ServiceTypeSchema,
  label: z.string().min(1),
  estimatedCrowdLevel: CrowdLevelSchema,
  estimatedDensityScore: z.number().min(0).max(100).nullable(),
  scheduleNote: z.string().min(1),
});

export const DataFreshnessStatusSchema = z.enum([
  "fresh",
  "aging",
  "stale",
  "offline",
]);

export type DataFreshnessStatus = z.infer<typeof DataFreshnessStatusSchema>;

export const JourneyLegSchema = z.object({
  legIndex: z.number().int().min(1),
  line: RailwayLineSchema,
  lineName: z.string().min(1),
  direction: DirectionSchema,
  fromStationCode: z.string().min(2),
  fromStationName: z.string().min(1),
  toStationCode: z.string().min(2),
  toStationName: z.string().min(1),
  intermediateStationCodes: z.array(z.string().min(2)),
  stopCount: z.number().int().min(1),
  estimatedCrowdLevel: CrowdLevelSchema,
  estimatedDensityScore: z.number().min(0).max(100).nullable(),
  confidence: z.number().min(0).max(1),
  freshnessStatus: DataFreshnessStatusSchema,
  informationKind: InformationKindSchema,
  observationCount: z.number().int().min(0),
  recommendedCoachCategory: CoachCategorySchema,
  recommendedCoachNumbers: z.array(z.number().int().min(1).max(15)),
  alternativeTrainOptions: z.array(JourneyAlternativeTrainOptionSchema),
});

export const JourneyScheduleVerificationSchema = z.object({
  verifiedDepartureTime: z.null(),
  verifiedDurationMinutes: z.null(),
  liveAvailabilityVerified: z.literal(false),
  scheduleNote: z.string().min(1),
});

export const JourneyAlternativeSchema = z.object({
  journeyId: z.string().min(1),
  comparisonTags: z.array(JourneyComparisonModeSchema),
  totalStops: z.number().int().min(1),
  transferCount: z.number().int().min(0),
  interchangeStations: z.array(
    z.object({
      code: z.string().min(2),
      name: z.string().min(1),
      nameMr: z.string().min(1),
    }),
  ),
  legs: z.array(JourneyLegSchema).min(1),
  overallCrowdLevel: CrowdLevelSchema,
  overallDensityScore: z.number().min(0).max(100).nullable(),
  overallConfidence: z.number().min(0).max(1),
  freshnessStatus: DataFreshnessStatusSchema,
  informationKind: InformationKindSchema,
  scheduleVerification: JourneyScheduleVerificationSchema,
  recommendationExplanation: z.string().min(1),
  balancedScore: z.number(),
});

export const JourneyPlanResponseSchema = z.object({
  originStationCode: z.string().min(2),
  destinationStationCode: z.string().min(2),
  departurePeriod: DeparturePeriodSchema,
  preference: TravelPreferenceSchema,
  eligibleCategories: z.array(CoachCategorySchema).min(1),
  activeComparisonMode: JourneyComparisonModeSchema,
  isRouteSupported: z.boolean(),
  unsupportedReason: z.string().nullable(),
  alternatives: z.array(JourneyAlternativeSchema),
  isDemoData: z.boolean(),
  honestyNotice: z.string().min(1),
  updatedAtIso: z.string().datetime(),
});

export type DeparturePeriod = z.infer<typeof DeparturePeriodSchema>;
export type TravelPreference = z.infer<typeof TravelPreferenceSchema>;
export type JourneyComparisonMode = z.infer<typeof JourneyComparisonModeSchema>;
export type JourneyPlanRequest = z.infer<typeof JourneyPlanRequestSchema>;
export type JourneyAlternativeTrainOption = z.infer<typeof JourneyAlternativeTrainOptionSchema>;
export type JourneyLeg = z.infer<typeof JourneyLegSchema>;
export type JourneyScheduleVerification = z.infer<typeof JourneyScheduleVerificationSchema>;
export type JourneyAlternative = z.infer<typeof JourneyAlternativeSchema>;
export type JourneyPlanResponse = z.infer<typeof JourneyPlanResponseSchema>;

export const UserRoleSchema = z.enum(["guest", "commuter", "administrator"]);

export const AuthSignUpRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128)
    .regex(/[A-Z]/, "Password must include an uppercase letter.")
    .regex(/[a-z]/, "Password must include a lowercase letter.")
    .regex(/[0-9]/, "Password must include a digit.")
    .regex(/[^A-Za-z0-9]/, "Password must include a special character."),
});

export const AuthVerifyEmailRequestSchema = z.object({
  email: z.string().email().max(254),
  code: z.string().trim().min(4).max(12),
});

export const AuthSignInRequestSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export const AuthForgotPasswordRequestSchema = z.object({
  email: z.string().email().max(254),
});

export const AuthConfirmForgotPasswordRequestSchema = z.object({
  email: z.string().email().max(254),
  code: z.string().trim().min(4).max(12),
  newPassword: AuthSignUpRequestSchema.shape.password,
});

export const PrivacySettingsSchema = z.object({
  anonymousReportingOnly: z.boolean().default(true),
  retainReportHistory: z.boolean().default(true),
});

export const AuthUserProfileSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email(),
  role: UserRoleSchema,
  groups: z.array(z.string()),
  emailVerified: z.boolean(),
  privacySettings: PrivacySettingsSchema,
});

export const AuthSessionResponseSchema = z.object({
  accessToken: z.string().min(1),
  idToken: z.string().min(1),
  refreshToken: z.string().min(1).optional(),
  expiresInSeconds: z.number().int().positive(),
  user: AuthUserProfileSchema,
  authMode: z.enum(["cognito", "local_dev"]),
});

export const AuthActionMessageSchema = z.object({
  message: z.string().min(1),
  email: z.string().email().optional(),
  requiresEmailVerification: z.boolean().optional(),
});

export const AdminAuditSummarySchema = z.object({
  totalReportsRecorded: z.number().int().min(0),
  simulatedReportsExcluded: z.number().int().min(0),
  registeredUsersCount: z.number().int().min(0),
  cognitoConfigured: z.boolean(),
  generatedAtIso: z.string().datetime(),
});

export type UserRole = z.infer<typeof UserRoleSchema>;
export type AuthSignUpRequest = z.infer<typeof AuthSignUpRequestSchema>;
export type AuthVerifyEmailRequest = z.infer<typeof AuthVerifyEmailRequestSchema>;
export type AuthSignInRequest = z.infer<typeof AuthSignInRequestSchema>;
export type AuthForgotPasswordRequest = z.infer<typeof AuthForgotPasswordRequestSchema>;
export type AuthConfirmForgotPasswordRequest = z.infer<typeof AuthConfirmForgotPasswordRequestSchema>;
export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;
export type AuthUserProfile = z.infer<typeof AuthUserProfileSchema>;
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;
export type AuthActionMessage = z.infer<typeof AuthActionMessageSchema>;
export type AdminAuditSummary = z.infer<typeof AdminAuditSummarySchema>;

export const AdminAnalyticsRangeSchema = z.enum(["24h", "7d", "30d", "all"]);
export const AdminDataScopeSchema = z.enum(["real_only", "demonstration_only"]);
export const ModerationStatusSchema = z.enum(["pending", "approved", "flagged", "dismissed"]);
export const ModerationActionSchema = z.enum(["approve", "flag", "dismiss"]);

export const AdminStationOverviewItemSchema = z.object({
  stationCode: z.string().min(2),
  stationName: z.string().min(1),
  lines: z.array(RailwayLineSchema),
  lat: z.number(),
  lng: z.number(),
  crowdLevel: CrowdLevelSchema,
  averageDensityScore: z.number().min(0).max(100).nullable(),
  observationCount: z.number().int().min(0),
  averageConfidence: z.number().min(0).max(1),
  freshnessStatus: DataFreshnessStatusSchema,
});

export const AdminTimePeriodTrendItemSchema = z.object({
  period: z.enum(["morning_peak", "midday", "evening_peak", "late_night"]),
  label: z.string().min(1),
  averageDensityScore: z.number().min(0).max(100).nullable(),
  observationCount: z.number().int().min(0),
});

export const AdminRouteConditionItemSchema = z.object({
  line: RailwayLineSchema,
  lineName: z.string().min(1),
  averageDensityScore: z.number().min(0).max(100).nullable(),
  crowdLevel: CrowdLevelSchema,
  observationCount: z.number().int().min(0),
  peakStationCode: z.string().nullable(),
});

export const AdminCoachUtilizationItemSchema = z.object({
  coachNumber: z.number().int().min(1).max(15),
  averageDensityScore: z.number().min(0).max(100).nullable(),
  crowdLevel: CrowdLevelSchema,
  reportCount: z.number().int().min(0),
});

export const AdminModeratableReportSchema = z.object({
  reportId: z.string().min(1),
  line: RailwayLineSchema,
  stationCode: z.string().min(2),
  trainCode: z.string().min(1),
  coachNumber: z.number().int().min(1).max(15),
  crowdLevel: CrowdLevelSchema,
  source: DataSourceSchema,
  reportedAtIso: z.string().datetime(),
  confidence: z.number().min(0).max(1),
  imageQualityScore: z.number().min(0).max(1).optional(),
  moderationStatus: ModerationStatusSchema,
  isSimulated: z.boolean(),
});

export const ModerationActionRequestSchema = z.object({
  reportId: z.string().min(1),
  action: ModerationActionSchema,
  reason: z.string().trim().min(3).max(240),
});

export const ModerationAuditRecordSchema = z.object({
  auditId: z.string().min(1),
  reportId: z.string().min(1),
  action: ModerationActionSchema,
  previousStatus: ModerationStatusSchema,
  newStatus: ModerationStatusSchema,
  reason: z.string().min(1),
  moderatorSub: z.string().min(1),
  moderatorEmail: z.string().email(),
  timestampIso: z.string().datetime(),
});

export const AdminAnalyticsOverviewSchema = z.object({
  dataScope: AdminDataScopeSchema,
  range: AdminAnalyticsRangeSchema,
  isDemoData: z.boolean(),
  authorityDisclaimer: z.string().min(1),
  stationOverview: z.array(AdminStationOverviewItemSchema),
  timePeriodTrends: z.array(AdminTimePeriodTrendItemSchema),
  routeConditions: z.array(AdminRouteConditionItemSchema),
  coachUtilization: z.array(AdminCoachUtilizationItemSchema),
  reportActivity: z.object({
    totalRealReports: z.number().int().min(0),
    totalSimulatedExcluded: z.number().int().min(0),
    manualReports: z.number().int().min(0),
    aiAssistedReports: z.number().int().min(0),
    pendingModerationCount: z.number().int().min(0),
  }),
  aiScanStats: z.object({
    totalAiScans: z.number().int().min(0),
    averageImageQuality: z.number().min(0).max(1).nullable(),
    lowQualityScansCount: z.number().int().min(0),
  }),
  freshnessSummary: z.object({
    fresh: z.number().int().min(0),
    aging: z.number().int().min(0),
    stale: z.number().int().min(0),
    offline: z.number().int().min(0),
  }),
  lowConfidenceObservations: z.array(AdminModeratableReportSchema),
  moderationQueue: z.array(AdminModeratableReportSchema),
  recentAuditLogs: z.array(ModerationAuditRecordSchema),
  generatedAtIso: z.string().datetime(),
});

export type AdminAnalyticsRange = z.infer<typeof AdminAnalyticsRangeSchema>;
export type AdminDataScope = z.infer<typeof AdminDataScopeSchema>;
export type ModerationStatus = z.infer<typeof ModerationStatusSchema>;
export type ModerationAction = z.infer<typeof ModerationActionSchema>;
export type AdminStationOverviewItem = z.infer<typeof AdminStationOverviewItemSchema>;
export type AdminTimePeriodTrendItem = z.infer<typeof AdminTimePeriodTrendItemSchema>;
export type AdminRouteConditionItem = z.infer<typeof AdminRouteConditionItemSchema>;
export type AdminCoachUtilizationItem = z.infer<typeof AdminCoachUtilizationItemSchema>;
export type AdminModeratableReport = z.infer<typeof AdminModeratableReportSchema>;
export type ModerationActionRequest = z.infer<typeof ModerationActionRequestSchema>;
export type ModerationAuditRecord = z.infer<typeof ModerationAuditRecordSchema>;
export type AdminAnalyticsOverview = z.infer<typeof AdminAnalyticsOverviewSchema>;

