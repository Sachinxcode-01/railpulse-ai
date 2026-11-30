import { AppError } from "../../errors/app-error";

export const MAX_SCANNER_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ValidatedImage {
  format: "jpeg" | "png";
  width: number;
  height: number;
  byteLength: number;
  sanitizedBytes: Uint8Array;
  metadataStripped: boolean;
}

function isJpeg(buf: Uint8Array): boolean {
  return buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isPng(buf: Uint8Array): boolean {
  return (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function sanitizeJpeg(buf: Uint8Array): {
  sanitizedBytes: Uint8Array;
  width: number;
  height: number;
  metadataStripped: boolean;
} {
  const chunks: Uint8Array[] = [buf.slice(0, 2)]; // SOI 0xFFD8
  let offset = 2;
  let width = 0;
  let height = 0;
  let metadataStripped = false;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      chunks.push(buf.slice(offset));
      break;
    }

    const marker = buf[offset + 1]!;
    // SOS (Start of Scan) or EOI: copy rest of stream intact
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buf.slice(offset));
      break;
    }

    // Standalone markers without length
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buf.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    if (offset + 3 >= buf.length) {
      break;
    }

    const segLength = ((buf[offset + 2]! << 8) | buf[offset + 3]!) >>> 0;
    const segEnd = offset + 2 + segLength;
    if (segLength < 2 || segEnd > buf.length) {
      throw new AppError("VALIDATION_ERROR", "Corrupted JPEG segment structure.", 400);
    }

    // Extract dimensions from SOF0..SOF3
    if (marker >= 0xc0 && marker <= 0xc3 && segLength >= 7) {
      height = (buf[offset + 5]! << 8) | buf[offset + 6]!;
      width = (buf[offset + 7]! << 8) | buf[offset + 8]!;
    }

    // Strip APP1..APP15 (EXIF/XMP/IPTC) and COM (0xFE), keep APP0 (JFIF)
    const isRemovableMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (isRemovableMetadata) {
      metadataStripped = true;
    } else {
      chunks.push(buf.slice(offset, segEnd));
    }

    offset = segEnd;
  }

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const sanitizedBytes = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    sanitizedBytes.set(chunk, cursor);
    cursor += chunk.length;
  }

  return { sanitizedBytes, width, height, metadataStripped };
}

function sanitizePng(buf: Uint8Array): {
  sanitizedBytes: Uint8Array;
  width: number;
  height: number;
  metadataStripped: boolean;
} {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);

  const chunks: Uint8Array[] = [buf.slice(0, 8)]; // PNG signature
  let offset = 8;
  let metadataStripped = false;
  const STRIP_CHUNKS = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);

  while (offset + 12 <= buf.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(
      buf[offset + 4]!,
      buf[offset + 5]!,
      buf[offset + 6]!,
      buf[offset + 7]!,
    );
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > buf.length) {
      throw new AppError("VALIDATION_ERROR", "Corrupted PNG chunk structure.", 400);
    }

    if (STRIP_CHUNKS.has(type)) {
      metadataStripped = true;
    } else {
      chunks.push(buf.slice(offset, chunkEnd));
    }

    offset = chunkEnd;
    if (type === "IEND") break;
  }

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const sanitizedBytes = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    sanitizedBytes.set(chunk, cursor);
    cursor += chunk.length;
  }

  return { sanitizedBytes, width, height, metadataStripped };
}

export function validateAndSanitizeImage(rawBytes: Uint8Array): ValidatedImage {
  if (rawBytes.byteLength === 0) {
    throw new AppError("VALIDATION_ERROR", "Uploaded image is empty.", 400);
  }
  if (rawBytes.byteLength > MAX_SCANNER_IMAGE_BYTES) {
    throw new AppError(
      "VALIDATION_ERROR",
      `Image exceeds maximum allowed size of ${MAX_SCANNER_IMAGE_BYTES / (1024 * 1024)} MB.`,
      400,
    );
  }

  if (isJpeg(rawBytes)) {
    const res = sanitizeJpeg(rawBytes);
    return {
      format: "jpeg",
      width: res.width,
      height: res.height,
      byteLength: res.sanitizedBytes.byteLength,
      sanitizedBytes: res.sanitizedBytes,
      metadataStripped: res.metadataStripped,
    };
  }

  if (isPng(rawBytes)) {
    const res = sanitizePng(rawBytes);
    return {
      format: "png",
      width: res.width,
      height: res.height,
      byteLength: res.sanitizedBytes.byteLength,
      sanitizedBytes: res.sanitizedBytes,
      metadataStripped: res.metadataStripped,
    };
  }

  throw new AppError(
    "VALIDATION_ERROR",
    "Unsupported image format. Only valid JPEG and PNG images are accepted.",
    400,
  );
}
