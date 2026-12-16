import { ImageQualityMetrics } from '../types.ts';

export interface PreprocessOptions {
  maxWidth?: number;
  maxHeight?: number;
  applyContrastEnhance?: boolean;
  applyUnsharpMask?: boolean;
  quality?: number;
  turboMode?: boolean;
}

export interface PreprocessedImageResult {
  originalDataUrl: string;
  processedDataUrl: string;
  processedBase64: string;
  mimeType: string;
  metrics: ImageQualityMetrics;
}

/**
 * Loads an image from any URL or Base64 into an HTMLImageElement safely,
 * converting remote URLs to blob/data URLs if CORS blocks direct canvas access.
 */
async function loadImage(src: string): Promise<HTMLImageElement> {
  const tryLoad = (url: string, withCors: boolean) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (withCors && (url.startsWith('http://') || url.startsWith('https://'))) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = url;
    });

  try {
    return await tryLoad(src, true);
  } catch {
    if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
      try {
        const resp = await fetch(src);
        if (resp.ok) {
          const blob = await resp.blob();
          const objectUrl = URL.createObjectURL(blob);
          try {
            const loaded = await tryLoad(objectUrl, false);
            return loaded;
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        }
      } catch {
        // continue to non-CORS retry
      }
    }
    return await tryLoad(src, false);
  }
}

/**
 * Analyzes pixel metrics: luminance, contrast, and approximate Laplacian sharpness
 */
function analyzeImageData(imageData: ImageData): {
  brightness: 'optimal' | 'underexposed' | 'overexposed';
  brightnessScore: number;
  contrastScore: number;
  sharpness: 'optimal' | 'acceptable' | 'blurry';
  sharpnessScore: number;
} {
  const { data, width, height } = imageData;
  const totalPixels = width * height;
  let luminanceSum = 0;
  let luminanceSqSum = 0;

  // Sampling for ultra-fast luminance & Laplacian focus estimation
  const step = Math.max(2, Math.floor(totalPixels / 12000));
  let sampledCount = 0;

  for (let i = 0; i < data.length; i += 4 * step) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    luminanceSum += lum;
    luminanceSqSum += lum * lum;
    sampledCount++;
  }

  const meanLum = sampledCount > 0 ? luminanceSum / sampledCount : 128;
  const varianceLum = sampledCount > 0 ? Math.max(0, (luminanceSqSum / sampledCount) - (meanLum * meanLum)) : 400;
  const contrastScore = Math.min(100, Math.round(Math.sqrt(varianceLum) * 1.5));

  // Sub-sampled Laplacian variance estimate (stride 4) for instant sharpness check
  let laplacianSum = 0;
  let laplacianCount = 0;
  const rowStride = width * 4;

  for (let y = 1; y < height - 1; y += 4) {
    for (let x = 1; x < width - 1; x += 4) {
      const idx = (y * width + x) * 4;
      const center = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      const top = 0.299 * data[idx - rowStride] + 0.587 * data[idx - rowStride + 1] + 0.114 * data[idx - rowStride + 2];
      const bottom = 0.299 * data[idx + rowStride] + 0.587 * data[idx + rowStride + 1] + 0.114 * data[idx + rowStride + 2];
      const left = 0.299 * data[idx - 4] + 0.587 * data[idx - 3] + 0.114 * data[idx - 2];
      const right = 0.299 * data[idx + 4] + 0.587 * data[idx + 5] + 0.114 * data[idx + 6];

      const lap = Math.abs(4 * center - top - bottom - left - right);
      laplacianSum += lap;
      laplacianCount++;
    }
  }

  const avgLaplacian = laplacianCount > 0 ? laplacianSum / laplacianCount : 15;
  const sharpnessScore = Math.min(100, Math.round(avgLaplacian * 3.8));

  // Determine brightness status
  let brightness: 'optimal' | 'underexposed' | 'overexposed' = 'optimal';
  if (meanLum < 55) {
    brightness = 'underexposed';
  } else if (meanLum > 215) {
    brightness = 'overexposed';
  }

  // Determine sharpness status
  let sharpness: 'optimal' | 'acceptable' | 'blurry' = 'acceptable';
  if (sharpnessScore >= 45) {
    sharpness = 'optimal';
  } else if (sharpnessScore < 20) {
    sharpness = 'blurry';
  }

  return {
    brightness,
    brightnessScore: Math.round(meanLum),
    contrastScore,
    sharpness,
    sharpnessScore
  };
}

// Precomputed 256-entry S-curve LUT (eliminates millions of floating-point ops per frame)
const CONTRAST_LUT = new Uint8ClampedArray(256);
for (let i = 0; i < 256; i++) {
  const x = i / 255;
  CONTRAST_LUT[i] = Math.round(x * x * (3 - 2 * x) * 255);
}

/**
 * Applies biometric adaptive contrast and feature enhancement using an O(1) LUT
 */
function applyBiometricFilters(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    data[i] = CONTRAST_LUT[data[i]];
    data[i + 1] = CONTRAST_LUT[data[i + 1]];
    data[i + 2] = CONTRAST_LUT[data[i + 2]];
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Main pre-processing pipeline for biometric scanning
 */
export async function preprocessBiometricImage(
  imageSrc: string,
  options: PreprocessOptions = {}
): Promise<PreprocessedImageResult> {
  const {
    turboMode = false,
    maxWidth = options.turboMode ? 448 : 640,
    maxHeight = options.turboMode ? 448 : 640,
    applyContrastEnhance = true,
    quality = options.turboMode ? 0.72 : 0.82
  } = options;

  const img = await loadImage(imageSrc);

  // Compute targeted dimensions keeping aspect ratio
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (!targetWidth || !targetHeight) {
    throw new Error('No se pudieron leer las dimensiones de la imagen seleccionada.');
  }

  if (targetWidth > maxWidth || targetHeight > maxHeight) {
    const ratio = Math.min(maxWidth / targetWidth, maxHeight / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  // Create high-fidelity canvas
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto de renderizado de imagen.');
  }

  // Use bicubic-like smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Draw image
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Calculate quality metrics before any destructive operations
  let qualityAnalysis: {
    sharpness: 'optimal' | 'acceptable' | 'blurry';
    sharpnessScore: number;
    brightness: 'optimal' | 'underexposed' | 'overexposed';
    brightnessScore: number;
    contrastScore: number;
  } = {
    sharpness: 'optimal',
    sharpnessScore: 65,
    brightness: 'optimal',
    brightnessScore: 120,
    contrastScore: 50
  };

  try {
    const initialImageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    qualityAnalysis = analyzeImageData(initialImageData);
    // Apply biometric enhancement filters to make landmarks distinct for AI
    if (applyContrastEnhance) {
      applyBiometricFilters(ctx, targetWidth, targetHeight);
    }
  } catch (canvasErr) {
    console.warn('Canvas pixel manipulation bypassed (CORS / tainted):', canvasErr);
  }

  let mimeType = 'image/jpeg';
  let processedDataUrl = imageSrc;
  let processedBase64 = '';

  try {
    processedDataUrl = canvas.toDataURL(mimeType, quality);
    processedBase64 = processedDataUrl.replace(/^data:image\/[^;]+;base64,/, '');
  } catch (taintedErr) {
    console.warn('Canvas toDataURL bypassed:', taintedErr);
    if (imageSrc.startsWith('data:image')) {
      const mimeMatch = imageSrc.match(/^data:(image\/[^;]+);base64,/);
      if (mimeMatch) mimeType = mimeMatch[1];
      processedBase64 = imageSrc.replace(/^data:image\/[^;]+;base64,/, '');
    }
  }

  // Fallback: If processedBase64 is still empty (e.g. tainted external image URL), fetch as blob
  if (!processedBase64 && (imageSrc.startsWith('http://') || imageSrc.startsWith('https://') || imageSrc.startsWith('/'))) {
    try {
      const resp = await fetch(imageSrc);
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob.type && blob.type.startsWith('image/')) {
          mimeType = blob.type;
        }
        const readerData = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        const mimeMatch = readerData.match(/^data:(image\/[^;]+);base64,/);
        if (mimeMatch) mimeType = mimeMatch[1];
        processedDataUrl = readerData;
        processedBase64 = readerData.replace(/^data:image\/[^;]+;base64,/, '');
      }
    } catch (fetchErr) {
      console.warn('Could not fetch image blob for base64:', fetchErr);
    }
  }

  if (!processedBase64) {
    throw new Error('No se pudo codificar la imagen para el escaneo. Intenta subir otra fotografía o usar la cámara.');
  }

  const metrics: ImageQualityMetrics = {
    sharpness: qualityAnalysis.sharpness,
    sharpnessScore: qualityAnalysis.sharpnessScore,
    brightness: qualityAnalysis.brightness,
    brightnessScore: qualityAnalysis.brightnessScore,
    contrastScore: qualityAnalysis.contrastScore,
    resolution: `${targetWidth} × ${targetHeight} px${turboMode ? ' (⚡ Modo Turbo)' : ''}`,
    preprocessed: applyContrastEnhance,
    turboMode: Boolean(turboMode)
  };

  return {
    originalDataUrl: imageSrc,
    processedDataUrl,
    processedBase64,
    mimeType,
    metrics
  };
}
