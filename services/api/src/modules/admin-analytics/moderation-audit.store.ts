import { randomUUID } from "node:crypto";
import type {
  ModerationAction,
  ModerationAuditRecord,
  ModerationStatus,
} from "@railpulse/contracts";

const ACTION_TO_STATUS: Record<ModerationAction, ModerationStatus> = {
  approve: "approved",
  flag: "flagged",
  dismiss: "dismissed",
};

export class InMemoryModerationAuditStore {
  private readonly statusByReportId = new Map<string, ModerationStatus>();
  private readonly auditLogs: ModerationAuditRecord[] = [];

  public getStatus(reportId: string): ModerationStatus {
    return this.statusByReportId.get(reportId) ?? "pending";
  }

  public recordModeration(params: {
    reportId: string;
    action: ModerationAction;
    reason: string;
    moderatorSub: string;
    moderatorEmail: string;
    nowIso?: string;
  }): ModerationAuditRecord {
    const previousStatus = this.getStatus(params.reportId);
    const newStatus = ACTION_TO_STATUS[params.action];
    this.statusByReportId.set(params.reportId, newStatus);

    const record: ModerationAuditRecord = {
      auditId: `aud-${randomUUID()}`,
      reportId: params.reportId,
      action: params.action,
      previousStatus,
      newStatus,
      reason: params.reason,
      moderatorSub: params.moderatorSub,
      moderatorEmail: params.moderatorEmail,
      timestampIso: params.nowIso ?? new Date().toISOString(),
    };

    this.auditLogs.unshift(record);
    return record;
  }

  public listAuditLogs(limit = 50): ModerationAuditRecord[] {
    return this.auditLogs.slice(0, limit);
  }
}

export const defaultModerationAuditStore = new InMemoryModerationAuditStore();
