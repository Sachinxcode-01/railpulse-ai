import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as cdk from "aws-cdk-lib";
import * as apigatewayv2 from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as budgets from "aws-cdk-lib/aws-budgets";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as logs from "aws-cdk-lib/aws-logs";
import * as s3 from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";
import { getStageConfig, type StageConfig } from "../config/stage-config";

export interface FoundationStackProps extends cdk.StackProps {
  stage: string;
}

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiDistPath = path.resolve(currentDir, "../../../services/api/dist");

export class FoundationStack extends cdk.Stack {
  public readonly stage: string;
  public readonly stageConfig: StageConfig;
  public readonly scannerBucket: s3.Bucket;
  public readonly crowdReportsTable: dynamodb.Table;
  public readonly coachOccupancyTable: dynamodb.Table;
  public readonly idempotencyTable: dynamodb.Table;
  public readonly userPool: cognito.UserPool;
  public readonly userPoolClient: cognito.UserPoolClient;
  public readonly httpApi: apigatewayv2.HttpApi;

  constructor(scope: Construct, id: string, props: FoundationStackProps) {
    super(scope, id, props);
    this.stage = props.stage;
    this.stageConfig = getStageConfig(props.stage);

    cdk.Tags.of(this).add("Project", "RailPulse-AI");
    cdk.Tags.of(this).add("Stage", this.stageConfig.stage);
    cdk.Tags.of(this).add("ManagedBy", "AWS-CDK");

    // 1. Private S3 Upload Bucket (never public, SSL-enforced, 1-day lifecycle cleanup)
    this.scannerBucket = new s3.Bucket(this, "ScannerFramesBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: false,
      removalPolicy: this.stageConfig.removalPolicy,
      autoDeleteObjects: this.stageConfig.removalPolicy === cdk.RemovalPolicy.DESTROY,
      lifecycleRules: [
        {
          id: "DeleteEphemeralScannerFrames",
          enabled: true,
          expiration: cdk.Duration.days(this.stageConfig.s3LifecycleExpirationDays),
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(1),
        },
      ],
    });

    // 2. DynamoDB Tables with TTL & GSIs
    this.crowdReportsTable = new dynamodb.Table(this, "CrowdReportsTable", {
      partitionKey: { name: "pk", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "sk", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttlEpoch",
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: this.stageConfig.pointInTimeRecovery,
      },
      removalPolicy: this.stageConfig.removalPolicy,
    });
    this.crowdReportsTable.addGlobalSecondaryIndex({
      indexName: "byTrainUpdated",
      partitionKey: { name: "trainCode", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "reportedAtIso", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.coachOccupancyTable = new dynamodb.Table(this, "CoachOccupancyTable", {
      partitionKey: { name: "pk", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "sk", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttlEpoch",
      pointInTimeRecoverySpecification: {
        pointInTimeRecoveryEnabled: this.stageConfig.pointInTimeRecovery,
      },
      removalPolicy: this.stageConfig.removalPolicy,
    });
    this.coachOccupancyTable.addGlobalSecondaryIndex({
      indexName: "byStationLine",
      partitionKey: { name: "stationLineKey", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "updatedAtIso", type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.idempotencyTable = new dynamodb.Table(this, "IdempotencyTable", {
      partitionKey: { name: "idempotencyKey", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "ttlEpoch",
      removalPolicy: this.stageConfig.removalPolicy,
    });

    // 2b. Amazon Cognito User Pool (Minimal PII: email only, RBAC groups, email recovery)
    this.userPool = new cognito.UserPool(this, "RailPulseUserPool", {
      userPoolName: `railpulse-users-${this.stageConfig.stage}`,
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: this.stageConfig.removalPolicy,
    });

    this.userPoolClient = new cognito.UserPoolClient(this, "RailPulseWebClient", {
      userPool: this.userPool,
      generateSecret: false,
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      preventUserExistenceErrors: true,
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
    });

    new cognito.CfnUserPoolGroup(this, "CommuterGroup", {
      userPoolId: this.userPool.userPoolId,
      groupName: "Commuter",
      description: "Authenticated commuters submitting crowd reports and viewing personal history.",
    });

    new cognito.CfnUserPoolGroup(this, "AdministratorGroup", {
      userPoolId: this.userPool.userPoolId,
      groupName: "Administrator",
      description: "Platform administrators with access to system audit summaries.",
    });

    // 3. CloudWatch Log Groups with Short Retention
    const apiLogGroup = new logs.LogGroup(this, "ApiRouterLogGroup", {
      retention: this.stageConfig.logRetention,
      removalPolicy: this.stageConfig.removalPolicy,
    });

    const scannerLogGroup = new logs.LogGroup(this, "AiScannerLogGroup", {
      retention: this.stageConfig.logRetention,
      removalPolicy: this.stageConfig.removalPolicy,
    });

    // 4. Least-Privilege IAM Roles & Lambda Functions
    const commonEnv = {
      NODE_ENV: this.stageConfig.stage === "prod" ? "production" : "development",
      DYNAMODB_TABLE_PREFIX: `railpulse-${this.stageConfig.stage}`,
      CROWD_REPORTS_TABLE: this.crowdReportsTable.tableName,
      COACH_OCCUPANCY_TABLE: this.coachOccupancyTable.tableName,
      IDEMPOTENCY_TABLE: this.idempotencyTable.tableName,
      COGNITO_USER_POOL_ID: this.userPool.userPoolId,
      COGNITO_CLIENT_ID: this.userPoolClient.userPoolClientId,
      LOG_LEVEL: this.stageConfig.stage === "prod" ? "info" : "debug",
    };

    const apiRouterFn = new lambda.Function(this, "ApiRouterFunction", {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: "handlers/lambda-router.handler",
      code: lambda.Code.fromAsset(apiDistPath),
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      logGroup: apiLogGroup,
      environment: commonEnv,
    });
    this.crowdReportsTable.grantReadWriteData(apiRouterFn);
    this.coachOccupancyTable.grantReadWriteData(apiRouterFn);
    this.idempotencyTable.grantReadWriteData(apiRouterFn);

    const aiScannerFn = new lambda.Function(this, "AiScannerFunction", {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: "handlers/lambda-router.handler",
      code: lambda.Code.fromAsset(apiDistPath),
      memorySize: 512,
      timeout: cdk.Duration.seconds(15),
      logGroup: scannerLogGroup,
      environment: {
        ...commonEnv,
        S3_SCANNER_BUCKET: this.scannerBucket.bucketName,
      },
    });
    this.coachOccupancyTable.grantReadWriteData(aiScannerFn);
    this.idempotencyTable.grantReadWriteData(aiScannerFn);
    this.scannerBucket.grantReadWrite(aiScannerFn);
    this.scannerBucket.grantDelete(aiScannerFn);
    aiScannerFn.addToRolePolicy(
      new iam.PolicyStatement({
        sid: "AllowDoorwayPersonLabelDetectionOnly",
        effect: iam.Effect.ALLOW,
        actions: ["rekognition:DetectLabels"],
        resources: ["*"],
      }),
    );

    // 5. Amazon API Gateway HTTP API with Restricted CORS & Throttling
    this.httpApi = new apigatewayv2.HttpApi(this, "RailPulseHttpApi", {
      apiName: `railpulse-api-${this.stageConfig.stage}`,
      createDefaultStage: false,
      corsPreflight: {
        allowOrigins: this.stageConfig.allowedOrigins,
        allowMethods: [
          apigatewayv2.CorsHttpMethod.GET,
          apigatewayv2.CorsHttpMethod.POST,
          apigatewayv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: [
          "content-type",
          "authorization",
          "x-correlation-id",
          "idempotency-key",
        ],
        maxAge: cdk.Duration.hours(1),
      },
    });

    new apigatewayv2.HttpStage(this, "DefaultApiStage", {
      httpApi: this.httpApi,
      stageName: "$default",
      autoDeploy: true,
      throttle: {
        rateLimit: this.stageConfig.throttlingRateLimit,
        burstLimit: this.stageConfig.throttlingBurstLimit,
      },
    });

    const apiIntegration = new HttpLambdaIntegration("ApiRouterIntegration", apiRouterFn);
    const scannerIntegration = new HttpLambdaIntegration("AiScannerIntegration", aiScannerFn);

    const apiRoutes: Array<{ path: string; method: apigatewayv2.HttpMethod }> = [
      { path: "/v1/health", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/lines", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/stations", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/stations/{stationCode}/dashboard", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/stations/{stationCode}/heatmap", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/stations/{stationCode}/predictions", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/trains/{trainId}/coaches", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/trains/{trainId}/recommendations", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/reports", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/reports", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/journeys/plan", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/signup", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/verify-email", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/signin", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/forgot-password", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/confirm-forgot-password", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/signout", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/auth/me", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/auth/reports", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/auth/privacy", method: apigatewayv2.HttpMethod.PATCH },
      { path: "/v1/auth/account", method: apigatewayv2.HttpMethod.DELETE },
      { path: "/v1/admin/audit-summary", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/admin/analytics", method: apigatewayv2.HttpMethod.GET },
      { path: "/v1/admin/moderation", method: apigatewayv2.HttpMethod.POST },
      { path: "/v1/admin/audit-logs", method: apigatewayv2.HttpMethod.GET },
    ];

    for (const route of apiRoutes) {
      this.httpApi.addRoutes({
        path: route.path,
        methods: [route.method],
        integration: apiIntegration,
      });
    }

    this.httpApi.addRoutes({
      path: "/v1/scanner/estimate",
      methods: [apigatewayv2.HttpMethod.POST],
      integration: scannerIntegration,
    });
    this.httpApi.addRoutes({
      path: "/v1/scanner/upload-url",
      methods: [apigatewayv2.HttpMethod.POST],
      integration: scannerIntegration,
    });
    this.httpApi.addRoutes({
      path: "/v1/scanner/analyze",
      methods: [apigatewayv2.HttpMethod.POST],
      integration: scannerIntegration,
    });

    // 6. Cost Monitoring (AWS Budget) & Error Alarm
    const budgetName = `railpulse-monthly-budget-${this.stageConfig.stage}`;
    new budgets.CfnBudget(this, "MonthlyCostBudget", {
      budget: {
        budgetName,
        budgetType: "COST",
        timeUnit: "MONTHLY",
        budgetLimit: {
          amount: this.stageConfig.monthlyBudgetUsd,
          unit: "USD",
        },
        costFilters: {
          TagKeyValue: [`user:Project$RailPulse-AI`],
        },
      },
    });

    new cloudwatch.Alarm(this, "ApiRouterErrorAlarm", {
      metric: apiRouterFn.metricErrors({
        period: cdk.Duration.minutes(5),
      }),
      threshold: 5,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      alarmDescription: `Alerts when RailPulse API Router Lambda errors exceed threshold in ${this.stageConfig.stage}.`,
    });

    // 7. Stack Outputs
    new cdk.CfnOutput(this, "HttpApiUrl", {
      value: this.httpApi.apiEndpoint,
    });
    new cdk.CfnOutput(this, "ScannerBucketName", {
      value: this.scannerBucket.bucketName,
    });
    new cdk.CfnOutput(this, "CrowdReportsTableName", {
      value: this.crowdReportsTable.tableName,
    });
    new cdk.CfnOutput(this, "CoachOccupancyTableName", {
      value: this.coachOccupancyTable.tableName,
    });
    new cdk.CfnOutput(this, "IdempotencyTableName", {
      value: this.idempotencyTable.tableName,
    });
    new cdk.CfnOutput(this, "CognitoUserPoolId", {
      value: this.userPool.userPoolId,
    });
    new cdk.CfnOutput(this, "CognitoClientId", {
      value: this.userPoolClient.userPoolClientId,
    });
    new cdk.CfnOutput(this, "MonthlyBudgetName", {
      value: budgetName,
    });
  }
}
