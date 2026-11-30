import * as fs from "node:fs";
import * as path from "node:path";
import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import {
  InMemoryRateLimiter,
  routeApiRequest,
} from "../../services/api/src/index";
import { getStageConfig } from "../../infrastructure/lib/config/stage-config";

describe("Phase 05 Backend API Modules & Middleware", () => {
  it("routes all 8 modules with correlation IDs and Zod validation", async () => {
    const corrId = "corr-phase05-test";

    const health = await routeApiRequest({
      method: "GET",
      path: "/v1/health",
      requestId: corrId,
    });
    expect(health.statusCode).toBe(200);

    const lines = await routeApiRequest({
      method: "GET",
      path: "/v1/lines",
      headers: { "x-correlation-id": corrId },
    });
    expect(lines.statusCode).toBe(200);
    expect(lines.headers["x-correlation-id"]).toBe(corrId);

    const stations = await routeApiRequest({
      method: "GET",
      path: "/v1/stations",
      query: { line: "WR" },
    });
    expect(stations.statusCode).toBe(200);

    const invalidReport = await routeApiRequest({
      method: "POST",
      path: "/v1/reports",
      body: { coachNumber: 99 },
    });
    expect(invalidReport.statusCode).toBe(400);
    expect(invalidReport.body.ok).toBe(false);

    const idemKey = `idem-${Date.now()}`;
    const firstReport = await routeApiRequest({
      method: "POST",
      path: "/v1/reports",
      headers: { "idempotency-key": idemKey },
      body: {
        line: "WR",
        stationCode: "DR",
        trainCode: "WR-90412 FAST",
        coachNumber: 8,
        crowdLevel: "low",
      },
    });
    expect(firstReport.statusCode).toBe(201);

    const dupReport = await routeApiRequest({
      method: "POST",
      path: "/v1/reports",
      headers: { "idempotency-key": idemKey },
      body: {
        line: "WR",
        stationCode: "DR",
        trainCode: "WR-90412 FAST",
        coachNumber: 8,
        crowdLevel: "low",
      },
    });
    expect(dupReport.statusCode).toBe(200);
    expect((dupReport.body as { data: { deduplicated: boolean } }).data.deduplicated).toBe(
      true,
    );

    const scan = await routeApiRequest({
      method: "POST",
      path: "/v1/scanner/estimate",
      body: { line: "WR", stationCode: "DR", coachNumber: 8 },
    });
    expect(scan.statusCode).toBe(200);
    expect((scan.body as { data: { frameDeleted: boolean } }).data.frameDeleted).toBe(true);

    const coaches = await routeApiRequest({
      method: "GET",
      path: "/v1/trains/demo-wr-90412/coaches",
      query: { line: "WR" },
    });
    expect(coaches.statusCode).toBe(200);

    const heatmap = await routeApiRequest({
      method: "GET",
      path: "/v1/stations/DR/heatmap",
      query: { line: "WR" },
    });
    expect(heatmap.statusCode).toBe(200);

    const recs = await routeApiRequest({
      method: "GET",
      path: "/v1/trains/demo-wr-90412/recommendations",
      query: { line: "WR", category: "general" },
    });
    expect(recs.statusCode).toBe(200);

    const preds = await routeApiRequest({
      method: "GET",
      path: "/v1/stations/DR/predictions",
      query: { line: "WR" },
    });
    expect(preds.statusCode).toBe(200);

    const notFound = await routeApiRequest({
      method: "GET",
      path: "/v1/does-not-exist",
    });
    expect(notFound.statusCode).toBe(404);
  });

  it("enforces per-client throttling with 429 RATE_LIMITED", () => {
    const limiter = new InMemoryRateLimiter(2, 60_000);
    expect(limiter.consume("client-a", 1000).remaining).toBe(1);
    expect(limiter.consume("client-a", 1001).remaining).toBe(0);
    expect(() => limiter.consume("client-a", 1002)).toThrow(/Rate limit exceeded/);
  });
});

describe("Phase 05 AWS CDK Stack Synthesis & Security Assertions", () => {
  it("configures environment-specific log retention, CORS, throttling, and budgets", () => {
    const dev = getStageConfig("dev");
    const prod = getStageConfig("prod");

    expect(dev.allowedOrigins).toEqual(["http://localhost:3000"]);
    expect(prod.allowedOrigins).toEqual(["https://railpulse.in", "https://app.railpulse.in"]);
    expect(dev.s3LifecycleExpirationDays).toBe(1);
    expect(prod.pointInTimeRecovery).toBe(true);
    expect(dev.monthlyBudgetUsd).toBe(15);
    expect(prod.monthlyBudgetUsd).toBe(100);
  });

  it("synthesizes private S3 bucket, TTL DynamoDB tables, short logs, throttling, and budget", () => {
    const templatePath = path.resolve(
      process.cwd(),
      "infrastructure/cdk.out/RailPulse-Foundation-dev.template.json",
    );
    const rawTemplate = JSON.parse(fs.readFileSync(templatePath, "utf-8")) as Record<
      string,
      unknown
    >;
    const template = Template.fromJSON(rawTemplate);

    // Private S3 bucket with BlockPublicAccess + 1-day lifecycle expiration
    template.hasResourceProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({
            ExpirationInDays: 1,
            Status: "Enabled",
          }),
        ]),
      },
    });

    // DynamoDB tables with TTL enabled
    template.hasResourceProperties("AWS::DynamoDB::Table", {
      TimeToLiveSpecification: {
        AttributeName: "ttlEpoch",
        Enabled: true,
      },
    });

    // CloudWatch LogGroups with 7-day retention
    template.hasResourceProperties("AWS::Logs::LogGroup", {
      RetentionInDays: 7,
    });

    // API Gateway HTTP API with restricted CORS (not *)
    template.hasResourceProperties("AWS::ApiGatewayV2::Api", {
      CorsConfiguration: Match.objectLike({
        AllowOrigins: ["http://localhost:3000"],
      }),
    });

    // API Gateway Stage with throttling
    template.hasResourceProperties("AWS::ApiGatewayV2::Stage", {
      DefaultRouteSettings: {
        ThrottlingBurstLimit: 100,
        ThrottlingRateLimit: 50,
      },
    });

    // Monthly Cost Budget
    template.hasResourceProperties("AWS::Budgets::Budget", {
      Budget: Match.objectLike({
        BudgetType: "COST",
        TimeUnit: "MONTHLY",
        BudgetLimit: {
          Amount: 15,
          Unit: "USD",
        },
      }),
    });
  }, 30_000);
});
