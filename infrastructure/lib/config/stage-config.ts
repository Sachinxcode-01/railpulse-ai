import * as cdk from "aws-cdk-lib";
import * as logs from "aws-cdk-lib/aws-logs";

export type StageName = "dev" | "staging" | "prod";

export interface StageConfig {
  stage: StageName;
  logRetention: logs.RetentionDays;
  allowedOrigins: string[];
  throttlingRateLimit: number;
  throttlingBurstLimit: number;
  s3LifecycleExpirationDays: number;
  monthlyBudgetUsd: number;
  removalPolicy: cdk.RemovalPolicy;
  pointInTimeRecovery: boolean;
}

const STAGE_CONFIGS: Record<StageName, StageConfig> = {
  dev: {
    stage: "dev",
    logRetention: logs.RetentionDays.ONE_WEEK,
    allowedOrigins: ["http://localhost:3000"],
    throttlingRateLimit: 50,
    throttlingBurstLimit: 100,
    s3LifecycleExpirationDays: 1,
    monthlyBudgetUsd: 15,
    removalPolicy: cdk.RemovalPolicy.DESTROY,
    pointInTimeRecovery: false,
  },
  staging: {
    stage: "staging",
    logRetention: logs.RetentionDays.ONE_WEEK,
    allowedOrigins: ["https://staging.railpulse.in"],
    throttlingRateLimit: 100,
    throttlingBurstLimit: 200,
    s3LifecycleExpirationDays: 1,
    monthlyBudgetUsd: 30,
    removalPolicy: cdk.RemovalPolicy.DESTROY,
    pointInTimeRecovery: true,
  },
  prod: {
    stage: "prod",
    logRetention: logs.RetentionDays.TWO_WEEKS,
    allowedOrigins: ["https://railpulse.in", "https://app.railpulse.in"],
    throttlingRateLimit: 250,
    throttlingBurstLimit: 500,
    s3LifecycleExpirationDays: 1,
    monthlyBudgetUsd: 100,
    removalPolicy: cdk.RemovalPolicy.RETAIN,
    pointInTimeRecovery: true,
  },
};

export function getStageConfig(rawStage: string): StageConfig {
  if (rawStage === "staging" || rawStage === "prod") {
    return STAGE_CONFIGS[rawStage];
  }
  return STAGE_CONFIGS.dev;
}
