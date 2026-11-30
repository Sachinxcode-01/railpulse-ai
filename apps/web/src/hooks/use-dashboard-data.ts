"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ManualCrowdReportInput,
  StationDashboardResponse,
} from "@railpulse/contracts";
import type { DashboardQueryParams } from "@/features/demo/demo-adapter";
import {
  fetchStationDashboard,
  submitAiDoorwayScan,
  submitManualCrowdReport,
} from "@/services/dashboard-api";
import { useUiStore } from "@/stores/ui-store";

export function dashboardQueryKey(
  params: DashboardQueryParams,
  useDemoAdapter: boolean,
) {
  return [
    "station-dashboard",
    params.line,
    params.stationCode,
    params.direction,
    params.serviceType,
    useDemoAdapter ? "demo" : "live",
  ] as const;
}

export function useStationDashboardQuery(params: DashboardQueryParams) {
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const isOffline = useUiStore((s) => s.isOffline);

  return useQuery({
    queryKey: dashboardQueryKey(params, useDemoAdapter),
    queryFn: () => fetchStationDashboard(params, { useDemoAdapter }),
    enabled: !isOffline || useDemoAdapter,
    staleTime: 25_000,
    refetchInterval: isOffline ? false : 30_000,
  });
}

export function useSubmitManualReportMutation(params: DashboardQueryParams) {
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ManualCrowdReportInput) =>
      submitManualCrowdReport(input, { useDemoAdapter }),
    onSuccess: (createdReport) => {
      const key = dashboardQueryKey(params, useDemoAdapter);
      queryClient.setQueryData<StationDashboardResponse>(key, (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          recentReports: [createdReport, ...prev.recentReports].slice(0, 6),
          updatedAtIso: createdReport.reportedAtIso,
        };
      });
    },
  });
}

export function useAiScanMutation() {
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);

  return useMutation({
    mutationFn: (input: {
      line: string;
      stationCode: string;
      coachNumber: number;
      frameDataUrl?: string;
    }) => submitAiDoorwayScan(input, { useDemoAdapter }),
  });
}
