import {
  AiScanResultSchema,
  CommuterReportSummarySchema,
  StationDashboardResponseSchema,
  type AiScanResult,
  type CommuterReportSummary,
  type ManualCrowdReportInput,
  type StationDashboardResponse,
} from "@railpulse/contracts";
import { getWebEnv } from "../config/env";
import {
  getDemoStationDashboard,
  runDemoAiScan,
  submitDemoManualReport,
  type DashboardQueryParams,
} from "../features/demo/demo-adapter";

export class DashboardApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "DashboardApiError";
  }
}

function getConfiguredApiBaseUrl(): string | null {
  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    return null;
  }
  return getWebEnv().NEXT_PUBLIC_API_BASE_URL;
}

export async function fetchStationDashboard(
  params: DashboardQueryParams,
  options: { useDemoAdapter: boolean },
): Promise<StationDashboardResponse> {
  if (options.useDemoAdapter) {
    return getDemoStationDashboard(params);
  }

  const baseUrl = getConfiguredApiBaseUrl();

  if (!baseUrl) {
    return {
      line: params.line,
      stationCode: params.stationCode,
      direction: params.direction,
      serviceType: params.serviceType,
      dataSourceMode: "unconnected",
      activeTrain: null,
      upcomingTrains: [],
      platformZones: [],
      recentReports: [],
      safetyGuidance: [
        "Wait behind the yellow platform safety line until the train halts.",
        "Allow alighting commuters to exit before boarding.",
        "RailPulse AI never displays simulated data as live railway telemetry.",
      ],
      updatedAtIso: new Date().toISOString(),
    };
  }

  const search = new URLSearchParams({
    line: params.line,
    direction: params.direction,
    serviceType: params.serviceType,
  });

  const res = await fetch(
    `${baseUrl.replace(/\/$/, "")}/v1/stations/${encodeURIComponent(params.stationCode)}/dashboard?${search.toString()}`,
    { headers: { Accept: "application/json" } },
  );

  if (!res.ok) {
    throw new DashboardApiError(
      `Live station telemetry request failed (${res.status}).`,
      `HTTP_${res.status}`,
    );
  }

  const payload = (await res.json()) as { data?: unknown };
  const parsed = StationDashboardResponseSchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new DashboardApiError(
      "Received invalid dashboard payload from AWS API.",
      "INVALID_CONTRACT",
    );
  }

  return parsed.data;
}

export async function submitManualCrowdReport(
  input: ManualCrowdReportInput,
  options: { useDemoAdapter: boolean },
): Promise<CommuterReportSummary> {
  if (options.useDemoAdapter) {
    return submitDemoManualReport(input);
  }

  const baseUrl = getConfiguredApiBaseUrl();
  if (!baseUrl) {
    throw new DashboardApiError(
      "Live AWS report submission is not connected yet. Enable Demo Adapter to test the workflow.",
      "BACKEND_UNCONNECTED",
    );
  }

  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    throw new DashboardApiError(
      `Failed to submit commuter report (${res.status}).`,
      `HTTP_${res.status}`,
    );
  }

  const payload = (await res.json()) as { data?: unknown };
  const parsed = CommuterReportSummarySchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new DashboardApiError("Invalid report response contract.", "INVALID_CONTRACT");
  }
  return parsed.data;
}

export async function submitAiDoorwayScan(
  input: { line: string; stationCode: string; coachNumber: number; frameDataUrl?: string },
  options: { useDemoAdapter: boolean },
): Promise<AiScanResult> {
  if (options.useDemoAdapter) {
    return runDemoAiScan(input.coachNumber);
  }

  const baseUrl = getConfiguredApiBaseUrl();
  if (!baseUrl) {
    throw new DashboardApiError(
      "Live Amazon Rekognition scanner is not connected yet. Enable Demo Adapter to preview doorway scoring.",
      "BACKEND_UNCONNECTED",
    );
  }

  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/scanner/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    throw new DashboardApiError(
      `AI doorway scan failed (${res.status}).`,
      `HTTP_${res.status}`,
    );
  }

  const payload = (await res.json()) as { data?: unknown };
  const parsed = AiScanResultSchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new DashboardApiError("Invalid AI scan response contract.", "INVALID_CONTRACT");
  }
  return parsed.data;
}
