import * as cdk from "aws-cdk-lib";
import { FoundationStack } from "../lib/stacks/foundation-stack";

const app = new cdk.App();

const stage = app.node.tryGetContext("stage") ?? "dev";

new FoundationStack(app, `RailPulse-Foundation-${stage}`, {
  stage,
  env: {
    ...(process.env.CDK_DEFAULT_ACCOUNT
      ? { account: process.env.CDK_DEFAULT_ACCOUNT }
      : {}),
    region: process.env.CDK_DEFAULT_REGION ?? "ap-south-1",
  },
});
