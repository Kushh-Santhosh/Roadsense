export interface ProcessedPhoto {
  blob: Blob;
  width: number;
  height: number;
  mimeType: 'image/webp' | 'image/jpeg';
  originalBytes: number;
  compressedBytes: number;
}

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_DIMENSION = 1600;

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!file.type || !file.type.startsWith('image/')) {
    return 'Please choose an image file (JPEG, PNG, WebP, or HEIC).';
  }
  if (file.size <= 0) {
    return 'That image file appears to be empty.';
  }
  if (file.size > MAX_INPUT_BYTES) {
    return 'Image must be under 15 MB.';
  }
  return null;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDim = MAX_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  if (width <= maxDim && height <= maxDim) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDim / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Resizes image to <=1600px on the longest side and re-encodes through HTMLCanvasElement,
 * which strips all EXIF metadata (camera model, timestamp, embedded GPS coordinates).
 */
export async function processReportPhoto(file: File): Promise<ProcessedPhoto> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const bitmap = await createImageBitmap(file);
  const { width, height } = computeScaledDimensions(bitmap.width, bitmap.height);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Could not initialize image processor.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const tryEncode = (type: 'image/webp' | 'image/jpeg', quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  let blob = await tryEncode('image/webp', 0.82);
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';
  if (!blob) {
    blob = await tryEncode('image/jpeg', 0.84);
    mimeType = 'image/jpeg';
  }
  if (!blob) {
    throw new Error('Could not compress image.');
  }

  return {
    blob,
    width,
    height,
    mimeType,
    originalBytes: file.size,
    compressedBytes: blob.size,
  };
}
