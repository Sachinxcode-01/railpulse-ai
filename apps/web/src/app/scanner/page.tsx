import { AppShell } from "@/components/navigation/app-shell";
import { Heading, Text } from "@/components/ui/typography";
import { ScannerWorkflow } from "@/features/scanner/scanner-workflow";

export default function ScannerPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <Heading as="h1" size="xl">
            AI Doorway Crowd Scanner
          </Heading>
          <Text variant="muted" className="mt-1">
            Privacy-first visible doorway passenger estimation powered by Amazon Rekognition
            DetectLabels with private ephemeral S3 uploads.
          </Text>
        </div>
        <ScannerWorkflow />
      </div>
    </AppShell>
  );
}
