import * as cdk from "aws-cdk-lib";
import type { Construct } from "constructs";

export interface FoundationStackProps extends cdk.StackProps {
  stage: string;
}

export class FoundationStack extends cdk.Stack {
  public readonly stage: string;

  constructor(scope: Construct, id: string, props: FoundationStackProps) {
    super(scope, id, props);
    this.stage = props.stage;

    cdk.Tags.of(this).add("Project", "RailPulse-AI");
    cdk.Tags.of(this).add("Stage", props.stage);
    cdk.Tags.of(this).add("ManagedBy", "AWS-CDK");
  }
}
