const MAX_DIMENSION = 1280;
const MAX_BYTES = 250 * 1024; // 250 KB target to stretch free-tier egress 4x further

export interface CompressedImageResult {
  dataUrl: string;
  name: string;
  sizeBytes: number;
}

/**
 * Computes target dimensions preserving aspect ratio within maxDimension.
 */
export function fitImageDimensions(
  width: number,
  height: number,
  maxDimension = MAX_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Compresses an uploaded image in the browser to WebP (max 1280px, <= 250 KB target)
 * so uploads stay fast on mobile data and stretch free-tier storage/egress quotas.
 */
export async function compressImageToWebp(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPG or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read file.'));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image.'));
    el.src = rawDataUrl;
  });

  const { width, height } = fitImageDimensions(img.naturalWidth, img.naturalHeight, MAX_DIMENSION);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported on this device.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/webp', quality);
  let approxBytes = Math.round((dataUrl.length * 3) / 4);

  while (approxBytes > MAX_BYTES && quality > 0.35) {
    quality = Math.max(0.35, quality - 0.1);
    dataUrl = canvas.toDataURL('image/webp', quality);
    approxBytes = Math.round((dataUrl.length * 3) / 4);
  }

  if (approxBytes > 1024 * 1024) {
    throw new Error('Image is still larger than 1 MB after compression. Try a smaller photo.');
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
  return {
    dataUrl,
    name: `${baseName}.webp`,
    sizeBytes: approxBytes,
  };
}

/**
 * Converts a base64 data URL into a binary Blob for Supabase Storage upload.
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header = '', base64 = ''] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mime = mimeMatch?.[1] ?? 'image/webp';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
