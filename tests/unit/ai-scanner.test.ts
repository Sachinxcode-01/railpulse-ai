import { describe, expect, it, vi } from "vitest";
import {
  evaluateDoorwayCrowd,
  handleAnalyzeScannerImage,
  handleCreateScannerUploadUrl,
  validateAndSanitizeImage,
  type ScannerAwsDeps,
} from "../../services/api/src/index";
import { InMemoryIdempotencyStore } from "../../services/api/src/core/idempotency";

function buildMinimalPngWithTextChunk(width = 640, height = 480): Uint8Array {
  // PNG signature + IHDR (13 bytes) + tEXt metadata chunk + IDAT (empty) + IEND
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

  const makeChunk = (type: string, data: number[]) => {
    const len = data.length;
    const lenBytes = [(len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff];
    const typeBytes = [...type].map((c) => c.charCodeAt(0));
    const crc = [0, 0, 0, 0];
    return [...lenBytes, ...typeBytes, ...data, ...crc];
  };

  const ihdrData = [
    (width >>> 24) & 0xff,
    (width >>> 16) & 0xff,
    (width >>> 8) & 0xff,
    width & 0xff,
    (height >>> 24) & 0xff,
    (height >>> 16) & 0xff,
    (height >>> 8) & 0xff,
    height & 0xff,
    8, // bit depth
    2, // color type
    0,
    0,
    0,
  ];

  const textData = [..."Comment\0GPS:19.01,72.84"].map((c) => c.charCodeAt(0));

  return new Uint8Array([
    ...sig,
    ...makeChunk("IHDR", ihdrData),
    ...makeChunk("tEXt", textData),
    ...makeChunk("IDAT", [0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01]),
    ...makeChunk("IEND", []),
  ]);
}

describe("Phase 07 Image Sanitizer & Crowd Heuristic", () => {
  it("validates PNG dimensions, strips metadata chunks, and rejects invalid magic bytes", () => {
    const pngWithMeta = buildMinimalPngWithTextChunk(800, 600);
    const sanitized = validateAndSanitizeImage(pngWithMeta);
    expect(sanitized.format).toBe("png");
    expect(sanitized.width).toBe(800);
    expect(sanitized.height).toBe(600);
    expect(sanitized.metadataStripped).toBe(true);
    expect(sanitized.sanitizedBytes.byteLength).toBeLessThan(pngWithMeta.byteLength);

    expect(() => validateAndSanitizeImage(new Uint8Array([1, 2, 3, 4]))).toThrow(
      /Unsupported image format/,
    );
  });

  it("distinguishes object-detection vs crowd-estimation confidence and handles unknown quality", () => {
    const dense = evaluateDoorwayCrowd({
      scanId: "scan-dense",
      coachNumber: 2,
      imageWidth: 800,
      imageHeight: 600,
      frameDeleted: true,
      isSampleDemo: false,
      labels: [
        {
          Name: "Person",
          Confidence: 92,
          Instances: Array.from({ length: 19 }, (_, idx) => ({
            Confidence: 90,
            BoundingBox: { Left: (idx % 6) * 0.14, Top: 0.25, Width: 0.1, Height: 0.4 },
          })),
        },
        { Name: "Train", Confidence: 88 },
      ],
    });
    expect(dense.visiblePersonCount).toBe(19);
    expect(dense.objectDetectionConfidence).toBe(0.9);
    expect(dense.crowdEstimationConfidence).toBeLessThan(dense.objectDetectionConfidence);
    expect(dense.qualityAssessment.issues).toContain("dense_occlusion");

    const inadequate = evaluateDoorwayCrowd({
      scanId: "scan-dark",
      coachNumber: 5,
      imageWidth: 800,
      imageHeight: 600,
      frameDeleted: true,
      isSampleDemo: false,
      labels: [{ Name: "Night", Confidence: 88 }],
    });
    expect(inadequate.crowdLevel).toBe("unknown");
    expect(inadequate.densityScore).toBeNull();
    expect(inadequate.qualityAssessment.status).toBe("inadequate");
  });
});

describe("Phase 07 AWS S3 + Rekognition Scanner Endpoints", () => {
  it("returns 503 SERVICE_UNAVAILABLE when S3_SCANNER_BUCKET is not configured", async () => {
    delete process.env.S3_SCANNER_BUCKET;
    const res = await handleCreateScannerUploadUrl({
      method: "POST",
      path: "/v1/scanner/upload-url",
      body: {
        sessionId: "sess-12345678",
        line: "WR",
        stationCode: "DR",
        coachNumber: 8,
        contentType: "image/png",
        fileSizeBytes: 1024,
      },
    });
    expect(res.statusCode).toBe(503);
    expect(res.body.ok).toBe(false);
  });

  it("enforces session ownership and deletes temporary S3 frame even on Rekognition failure", async () => {
    process.env.S3_SCANNER_BUCKET = "railpulse-test-bucket";
    const deleteObject = vi.fn(async () => undefined);
    const deps: ScannerAwsDeps = {
      createPresignedPutUrl: async () => "https://s3.ap-south-1.amazonaws.com/test/presigned",
      getObjectBytes: async () => buildMinimalPngWithTextChunk(800, 600),
      deleteObject,
      detectLabels: async () => [
        {
          Name: "Person",
          Confidence: 91,
          Instances: [
            {
              Confidence: 91,
              BoundingBox: { Left: 0.2, Top: 0.3, Width: 0.1, Height: 0.4 },
            },
          ],
        },
        { Name: "Train", Confidence: 85 },
      ],
    };

    const forbidden = await handleAnalyzeScannerImage(
      {
        method: "POST",
        path: "/v1/scanner/analyze",
        body: {
          sessionId: "sess-owner-1",
          s3ObjectKey: "scanner/sess-other-user/scan-1.png",
          line: "WR",
          stationCode: "DR",
          coachNumber: 8,
        },
      },
      deps,
      new InMemoryIdempotencyStore(),
    );
    expect(forbidden.statusCode).toBe(403);

    const okRes = await handleAnalyzeScannerImage(
      {
        method: "POST",
        path: "/v1/scanner/analyze",
        body: {
          sessionId: "sess-owner-1",
          s3ObjectKey: "scanner/sess-owner-1/scan-1.png",
          line: "WR",
          stationCode: "DR",
          coachNumber: 8,
        },
      },
      deps,
      new InMemoryIdempotencyStore(),
    );
    expect(okRes.statusCode).toBe(200);
    expect(deleteObject).toHaveBeenCalledTimes(1);

    const failingDeps: ScannerAwsDeps = {
      ...deps,
      detectLabels: async () => {
        throw new Error("Rekognition throttled");
      },
    };
    const errRes = await handleAnalyzeScannerImage(
      {
        method: "POST",
        path: "/v1/scanner/analyze",
        body: {
          sessionId: "sess-owner-1",
          s3ObjectKey: "scanner/sess-owner-1/scan-2.png",
          line: "WR",
          stationCode: "DR",
          coachNumber: 8,
        },
      },
      failingDeps,
      new InMemoryIdempotencyStore(),
    );
    expect(errRes.statusCode).toBe(503);
    expect(deleteObject).toHaveBeenCalledTimes(2);
    delete process.env.S3_SCANNER_BUCKET;
  });
});
