import type { ImageSegmenter } from '@mediapipe/tasks-vision';
import { calculateHairMaskAlphaByte } from './hairMaskMath';

const MEDIAPIPE_VERSION = '0.10.35';
const WASM_ROOTS = [
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
] as const;
const HAIR_MODEL = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite';
const MODEL_DOWNLOAD_TIMEOUT_MS = 25_000;

export type HairVisionStatus = 'loading' | 'ready' | 'error';
export type HairSegmenterMode = 'VIDEO' | 'IMAGE';
export type HairPhotoMask = {
  width: number;
  height: number;
  categories: Uint8Array;
  confidences?: Float32Array;
};

type MaskBuffer = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  pixels: ImageData;
};

const maskBuffers = new WeakMap<HTMLCanvasElement, MaskBuffer>();

async function downloadHairModel(): Promise<Uint8Array> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), MODEL_DOWNLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(HAIR_MODEL, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'force-cache',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Server model mengembalikan HTTP ${response.status}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength < 100_000) throw new Error('File model yang diterima terlalu kecil atau bukan file model yang valid.');
    return bytes;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw new Error('Unduhan model AI melewati batas waktu 25 detik.');
    if (error instanceof TypeError) throw new Error('Model AI tidak dapat diunduh. Periksa koneksi internet, VPN, firewall, atau pemblokir konten.');
    throw error instanceof Error ? error : new Error('Unduhan model AI gagal.');
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function createHairSegmenter(mode: HairSegmenterMode = 'VIDEO'): Promise<ImageSegmenter> {
  const modelPromise = downloadHairModel().catch(error => {
    const detail = error instanceof Error ? error.message : 'kesalahan unduhan tidak diketahui';
    throw new Error(`Model AI rambut gagal dimuat: ${detail}`);
  });
  // Keep the comparatively large MediaPipe runtime out of the initial app/menu
  // bundle; fetch it in parallel with the model only after visual processing starts.
  const [modelBuffer, { FilesetResolver, ImageSegmenter }] = await Promise.all([
    modelPromise,
    import('@mediapipe/tasks-vision'),
  ]);

  const failures: string[] = [];
  for (const wasmRoot of WASM_ROOTS) {
    try {
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const options = {
        baseOptions: { modelAssetBuffer: modelBuffer },
        runningMode: mode,
        outputCategoryMask: true,
        // Confidence values give much softer and more accurate edges than a hard class mask.
        outputConfidenceMasks: true,
      };
      try {
        return await ImageSegmenter.createFromOptions(vision, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'GPU' },
        });
      } catch {
        try {
          return await ImageSegmenter.createFromOptions(vision, options);
        } catch (cpuError) {
          const detail = cpuError instanceof Error ? cpuError.message : String(cpuError);
          failures.push(`${new URL(wasmRoot).hostname}: ${detail}`);
        }
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      failures.push(`${new URL(wasmRoot).hostname}: ${detail}`);
    }
  }
  throw new Error(`Runtime AI tidak dapat dijalankan pada perangkat ini. ${failures.join(' | ')}`);
}

function getMaskBuffer(outputCanvas: HTMLCanvasElement, width: number, height: number): MaskBuffer | null {
  const cached = maskBuffers.get(outputCanvas);
  if (cached && cached.canvas.width === width && cached.canvas.height === height) return cached;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const context = maskCanvas.getContext('2d', { willReadFrequently: false });
  if (!context) return null;
  const buffer = { canvas: maskCanvas, context, pixels: new ImageData(width, height) };
  maskBuffers.set(outputCanvas, buffer);
  return buffer;
}

/**
 * Recolors only the hair region. Confidence-based edge feathering and temporal
 * smoothing reduce jagged edges/flicker; CSS mix-blend-mode:color retains the
 * original hair's luminance and texture. Camera frames remain local to the device.
 */
export function renderHairColor(
  segmenter: ImageSegmenter,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  color: string,
  timestamp: number,
): void {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) return;

  const result = segmenter.segmentForVideo(video, timestamp);
  try {
    const mask = result.categoryMask;
    if (!mask) return;

    const maskWidth = mask.width;
    const maskHeight = mask.height;
    const categories = mask.getAsUint8Array();
    const confidenceMask = result.confidenceMasks?.[1];
    const confidences = confidenceMask?.getAsFloat32Array();
    const buffer = getMaskBuffer(canvas, maskWidth, maskHeight);
    if (!buffer) return;

    const pixels = buffer.pixels.data;
    for (let i = 0; i < categories.length; i++) {
      const offset = i * 4;
      // Confidence masks are preferred; category masks keep older runtimes compatible.
      pixels[offset] = 255;
      pixels[offset + 1] = 255;
      pixels[offset + 2] = 255;
      pixels[offset + 3] = calculateHairMaskAlphaByte(
        pixels[offset + 3] / 255,
        categories[i],
        confidences?.[i],
      );
    }
    buffer.context.putImageData(buffer.pixels, 0, 0);

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.filter = 'blur(1.1px)';
    context.drawImage(buffer.canvas, 0, 0, canvas.width, canvas.height);
    context.filter = 'none';
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = 'source-over';
  } finally {
    result.close();
  }
}

export function segmentHairPhoto(segmenter: ImageSegmenter, image: HTMLCanvasElement): HairPhotoMask {
  const result = segmenter.segment(image);
  try {
    const mask = result.categoryMask;
    if (!mask) throw new Error('Model tidak menghasilkan mask rambut untuk foto ini.');
    const confidenceMask = result.confidenceMasks?.[1];
    return {
      width: mask.width,
      height: mask.height,
      categories: mask.getAsUint8Array().slice(),
      confidences: confidenceMask?.getAsFloat32Array().slice(),
    };
  } finally {
    result.close();
  }
}

/**
 * Paint a saved hair mask onto a local still image. Inference is kept separate
 * from recoloring so users can try several shades without rerunning the model.
 */
export function renderHairPhotoColor(
  mask: HairPhotoMask,
  image: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  color: string,
): void {
  if (!image.width || !image.height || !mask.width || !mask.height) return;
  if (mask.categories.length !== mask.width * mask.height) return;

  const buffer = getMaskBuffer(canvas, mask.width, mask.height);
  if (!buffer) return;
  const pixels = buffer.pixels.data;
  for (let i = 0; i < mask.categories.length; i++) {
    const offset = i * 4;
    pixels[offset] = 255;
    pixels[offset + 1] = 255;
    pixels[offset + 2] = 255;
    pixels[offset + 3] = calculateHairMaskAlphaByte(0, mask.categories[i], mask.confidences?.[i]);
  }
  buffer.context.putImageData(buffer.pixels, 0, 0);
  buffer.context.globalCompositeOperation = 'source-in';
  buffer.context.fillStyle = color;
  buffer.context.fillRect(0, 0, mask.width, mask.height);
  buffer.context.globalCompositeOperation = 'source-over';

  if (canvas.width !== image.width || canvas.height !== image.height) {
    canvas.width = image.width;
    canvas.height = image.height;
  }
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'color';
  context.drawImage(buffer.canvas, 0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'source-over';
}

export function clearHairOverlay(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context?.clearRect(0, 0, canvas.width, canvas.height);
  const buffer = maskBuffers.get(canvas);
  if (buffer) buffer.pixels.data.fill(0);
}
