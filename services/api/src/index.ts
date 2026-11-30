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
  listMockReports,
  createMockReport,
} from "./modules/crowd-reports/crowd-reports.handler";
export {
  handleAiScanEstimate,
  runMockDoorwayEstimate,
  AiScanRequestSchema,
} from "./modules/ai-scanner/ai-scanner.handler";
export {
  handleGetCoachOccupancy,
  buildMockTrainOccupancy,
} from "./modules/coach-occupancy/coach-occupancy.handler";
export {
  handleGetPlatformHeatmap,
  buildMockPlatformHeatmap,
} from "./modules/platform-heatmaps/platform-heatmaps.handler";
export {
  handleGetRecommendations,
  computeCoachRecommendations,
} from "./modules/recommendations/recommendations.handler";
export {
  handleGetPredictions,
  buildMockPredictions,
} from "./modules/predictions/predictions.handler";
export { handler, routeApiRequest } from "./handlers/lambda-router";
