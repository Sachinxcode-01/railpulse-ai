export { getApiEnv } from "./config/env";
export {
  AppError,
  createErrorResponse,
  createSuccessResponse,
} from "./errors/app-error";
export {
  executeApiHandler,
  buildCorsHeaders,
  type ApiRequestContext,
  type HttpResponse,
} from "./core/http";
export { resolveCorrelationId, logStructured } from "./core/correlation";
export {
  InMemoryIdempotencyStore,
  defaultIdempotencyStore,
  extractIdempotencyKey,
  type IdempotencyStore,
} from "./core/idempotency";
export { InMemoryRateLimiter, defaultRateLimiter } from "./core/throttling";
export { parseWithSchema } from "./core/validation";

export { handleHealthCheck } from "./modules/health/health.handler";
export {
  handleListLines,
  handleListStations,
  listRailwayLines,
  listStations,
} from "./modules/railway-services/railway-services.handler";
export {
  handleListReports,
  handleCreateReport,
  handleUnauthorizedReportMutation,
  listMockReports,
  createMockReport,
  type CrowdReportRecord,
  type CrowdReportsRepository,
} from "./modules/crowd-reports/crowd-reports.handler";
export {
  InMemoryCrowdReportsRepository,
  DynamoDbCrowdReportsRepository,
  defaultCrowdReportsRepository,
} from "./modules/crowd-reports/crowd-reports.repository";
export {
  aggregateCoachObservations,
  HALF_LIFE_MINUTES,
  MAX_OBSERVATION_AGE_MINUTES,
  type IndividualCrowdObservation,
} from "./modules/crowd-reports/aggregation-engine";
export {
  handleAiScanEstimate,
  handleAnalyzeScannerImage,
  handleCreateScannerUploadUrl,
  runMockDoorwayEstimate,
  AiScanRequestSchema,
  type ScannerAwsDeps,
} from "./modules/ai-scanner/ai-scanner.handler";
export {
  validateAndSanitizeImage,
  MAX_SCANNER_IMAGE_BYTES,
} from "./modules/ai-scanner/image-sanitizer";
export {
  evaluateDoorwayCrowd,
  extractValidPersonBoxes,
} from "./modules/ai-scanner/crowd-heuristic";
export {
  handleGetCoachOccupancy,
  buildMockTrainOccupancy,
} from "./modules/coach-occupancy/coach-occupancy.handler";
export {
  DynamoDbCoachOccupancyRepository,
  filterExpiredObservations,
  DEFAULT_OBSERVATION_MAX_AGE_MS,
  type CoachOccupancyRepository,
} from "./modules/coach-occupancy/coach-occupancy.repository";
export {
  handleGetPlatformHeatmap,
  buildMockPlatformHeatmap,
  buildAggregatedPlatformHeatmap,
} from "./modules/platform-heatmaps/platform-heatmaps.handler";
export {
  handleGetRecommendations,
  computeCoachRecommendations,
} from "./modules/recommendations/recommendations.handler";
export {
  generateCoachRecommendations,
  MIN_RECOMMENDATION_CONFIDENCE,
  SIMILAR_SUITABILITY_BAND,
  type RecommendationEngineInput,
} from "./modules/recommendations/recommendation-engine";
export {
  handleGetPredictions,
  buildMockPredictions,
} from "./modules/predictions/predictions.handler";
export {
  generateStationForecast,
  evaluateForecastAgainstHeldOut,
  buildSimulatedHistoricalSeries,
  computeWeightedMovingAverage,
  computeExponentialSmoothing,
  MIN_HISTORICAL_OBSERVATIONS,
  type HistoricalCrowdPoint,
} from "./modules/predictions/forecast-engine";
export {
  planCrowdAwareJourneys,
} from "./modules/journey-planner/journey-planner.engine";
export {
  handlePlanJourney,
} from "./modules/journey-planner/journey-planner.handler";
export {
  verifyJwtToken,
  resolveAuthPrincipal,
  requireRole,
  deriveRoleFromGroups,
  type AuthPrincipal,
  type VerifiedPrincipal,
  type JwtVerifyOptions,
  type JwkWithKid,
} from "./modules/auth/jwt-verifier";
export {
  AwsCognitoAuthService,
  InMemoryLocalAuthService,
  defaultLocalAuthService,
  resolveAuthService,
  type AuthService,
} from "./modules/auth/cognito-auth.service";
export {
  authRateLimiter,
  handleSignUp,
  handleVerifyEmail,
  handleSignIn,
  handleForgotPassword,
  handleConfirmForgotPassword,
  handleSignOut,
  handleGetMe,
  handleGetMyReports,
  handleUpdatePrivacy,
  handleDeleteAccount,
  handleAdminAuditSummary,
} from "./modules/auth/auth.handler";
export {
  InMemoryModerationAuditStore,
  defaultModerationAuditStore,
} from "./modules/admin-analytics/moderation-audit.store";
export { computeAdminAnalyticsOverview } from "./modules/admin-analytics/admin-analytics.engine";
export {
  handleGetAdminAnalytics,
  handleModerateReport,
  handleGetAdminAuditLogs,
} from "./modules/admin-analytics/admin-analytics.handler";
export { handler, routeApiRequest } from "./handlers/lambda-router";
