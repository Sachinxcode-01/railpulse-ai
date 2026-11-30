import {
  ScannerAnalysisResponseSchema,
  ScannerUploadResponseSchema,
  type ScannerAnalysisResponse,
} from "@railpulse/contracts";
import type { RailwayLineId } from "@railpulse/constants";
import { getWebEnv } from "../config/env";

export class ScannerApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ScannerApiError";
  }
}

function getConfiguredApiBaseUrl(): string | null {
  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    return null;
  }
  return getWebEnv().NEXT_PUBLIC_API_BASE_URL;
}

function uploadWithProgress(
  uploadUrl: string,
  file: File,
  onProgress: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(
          new ScannerApiError(
            `S3 upload failed with HTTP ${xhr.status}.`,
            `S3_HTTP_${xhr.status}`,
          ),
        );
      }
    };
    xhr.onerror = () => {
      reject(new ScannerApiError("Network error during S3 upload.", "S3_NETWORK_ERR"));
    };
    xhr.send(file);
  });
}

export async function uploadAndAnalyzeDoorwayImage(params: {
  file: File;
  sessionId: string;
  line: RailwayLineId;
  stationCode: string;
  coachNumber: number;
  onProgress: (pct: number) => void;
}): Promise<ScannerAnalysisResponse> {
  const baseUrl = getConfiguredApiBaseUrl();
  if (!baseUrl) {
    throw new ScannerApiError(
      "AWS AI Scanner backend is not connected (NEXT_PUBLIC_API_BASE_URL is not configured). RailPulse AI never fabricates live AI results—use an Authorized Sample Demo below to preview the workflow.",
      "AWS_BACKEND_UNCONFIGURED",
    );
  }

  const normalizedBase = baseUrl.replace(/\/$/, "");
  const uploadMetaRes = await fetch(`${normalizedBase}/v1/scanner/upload-url`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sessionId: params.sessionId,
      line: params.line,
      stationCode: params.stationCode,
      coachNumber: params.coachNumber,
      contentType: params.file.type,
      fileSizeBytes: params.file.size,
    }),
  });

  const uploadMetaJson = (await uploadMetaRes.json()) as {
    ok?: boolean;
    data?: unknown;
    error?: { code?: string; message?: string };
  };

  if (!uploadMetaRes.ok || uploadMetaJson.ok === false) {
    throw new ScannerApiError(
      uploadMetaJson.error?.message ?? `Upload authorization failed (${uploadMetaRes.status}).`,
      uploadMetaJson.error?.code ?? `HTTP_${uploadMetaRes.status}`,
    );
  }

  const parsedUpload = ScannerUploadResponseSchema.safeParse(uploadMetaJson.data);
  if (!parsedUpload.success) {
    throw new ScannerApiError("Invalid upload authorization contract.", "INVALID_CONTRACT");
  }

  await uploadWithProgress(parsedUpload.data.uploadUrl, params.file, params.onProgress);

  const analyzeRes = await fetch(`${normalizedBase}/v1/scanner/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": parsedUpload.data.scanId,
    },
    body: JSON.stringify({
      sessionId: params.sessionId,
      s3ObjectKey: parsedUpload.data.s3ObjectKey,
      line: params.line,
      stationCode: params.stationCode,
      coachNumber: params.coachNumber,
    }),
  });

  const analyzeJson = (await analyzeRes.json()) as {
    ok?: boolean;
    data?: unknown;
    error?: { code?: string; message?: string };
  };

  if (!analyzeRes.ok || analyzeJson.ok === false) {
    throw new ScannerApiError(
      analyzeJson.error?.message ?? `Rekognition analysis failed (${analyzeRes.status}).`,
      analyzeJson.error?.code ?? `HTTP_${analyzeRes.status}`,
    );
  }

  const parsedAnalysis = ScannerAnalysisResponseSchema.safeParse(analyzeJson.data);
  if (!parsedAnalysis.success) {
    throw new ScannerApiError("Invalid scanner analysis contract.", "INVALID_CONTRACT");
  }

  return parsedAnalysis.data;
}
