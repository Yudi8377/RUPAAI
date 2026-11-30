import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';

const MEDIAPIPE_VERSION = '0.10.35';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const MODEL_TIMEOUT_MS = 25_000;
const WASM_ROOTS = [
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
] as const;

export type MakeupProduct = 'base' | 'contour' | 'blush' | 'eyes' | 'brows' | 'lips' | 'highlight';
export type FacePoint = { x: number; y: number };
export type FaceGeometry = {
  faceOval: FacePoint[];
  leftEye: FacePoint[];
  rightEye: FacePoint[];
  leftBrow: FacePoint[];
  rightBrow: FacePoint[];
  lipsOuter: FacePoint[];
  lipsInner: FacePoint[];
  leftCheek: FacePoint;
  rightCheek: FacePoint;
  leftEyeCenter: FacePoint;
  rightEyeCenter: FacePoint;
  mouthCenter: FacePoint;
  noseBridge: FacePoint[];
};
export type MakeupPalette = Record<MakeupProduct, string> & { intensity: number };

const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const LEFT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
const RIGHT_EYE = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
const LEFT_BROW = [46, 53, 52, 65, 55];
const RIGHT_BROW = [276, 283, 282, 295, 285];
const LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78];
const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const NOSE_BRIDGE = [168, 6, 197, 5, 4, 1];

function pointsFromIndices(landmarks: NormalizedLandmark[], indices: number[]): FacePoint[] | null {
  const points = indices.map(index => landmarks[index]);
  if (points.some(point => !point || !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;
  return points.map(({ x, y }) => ({ x: clamp(x, 0, 1), y: clamp(y, 0, 1) }));
}

function meanPoint(points: FacePoint[]): FacePoint {
  return points.reduce((mean, point) => ({ x: mean.x + point.x / points.length, y: mean.y + point.y / points.length }), { x: 0, y: 0 });
}

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function geometryFromFaceLandmarks(landmarks: NormalizedLandmark[]): FaceGeometry | null {
  if (landmarks.length < 468) return null;
  const faceOval = pointsFromIndices(landmarks, FACE_OVAL);
  const leftEye = pointsFromIndices(landmarks, LEFT_EYE);
  const rightEye = pointsFromIndices(landmarks, RIGHT_EYE);
  const leftBrow = pointsFromIndices(landmarks, LEFT_BROW);
  const rightBrow = pointsFromIndices(landmarks, RIGHT_BROW);
  const lipsOuter = pointsFromIndices(landmarks, LIPS_OUTER);
  const lipsInner = pointsFromIndices(landmarks, LIPS_INNER);
  const noseBridge = pointsFromIndices(landmarks, NOSE_BRIDGE);
  if (!faceOval || !leftEye || !rightEye || !leftBrow || !rightBrow || !lipsOuter || !lipsInner || !noseBridge) return null;

  const leftEyeCenter = meanPoint(leftEye);
  const rightEyeCenter = meanPoint(rightEye);
  const mouthCenter = meanPoint(lipsOuter);
  const eyeDistance = Math.max(0.04, Math.abs(rightEyeCenter.x - leftEyeCenter.x));
  const cheekY = leftEyeCenter.y + (mouthCenter.y - leftEyeCenter.y) * 0.58;
  return {
    faceOval,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    lipsOuter,
    lipsInner,
    noseBridge,
    leftEyeCenter: { ...leftEyeCenter },
    rightEyeCenter: { ...rightEyeCenter },
    mouthCenter,
    leftCheek: { x: leftEyeCenter.x - eyeDistance * 0.04, y: cheekY },
    rightCheek: { x: rightEyeCenter.x + eyeDistance * 0.04, y: cheekY },
  };
}

/**
 * Fixed landmarks for the built-in RUPAAI editorial portrait only. This lets
 * sandbox users explore the makeup controls without camera permissions or a
 * remote model; it is never used to claim detection on a user's own photo.
 */
export const DEMO_FACE_GEOMETRY: FaceGeometry = {
  faceOval: [
    { x: 0.50, y: 0.145 }, { x: 0.62, y: 0.17 }, { x: 0.69, y: 0.23 }, { x: 0.72, y: 0.33 },
    { x: 0.70, y: 0.43 }, { x: 0.64, y: 0.52 }, { x: 0.57, y: 0.565 }, { x: 0.50, y: 0.575 },
    { x: 0.43, y: 0.565 }, { x: 0.36, y: 0.52 }, { x: 0.30, y: 0.43 }, { x: 0.28, y: 0.33 },
    { x: 0.31, y: 0.23 }, { x: 0.38, y: 0.17 },
  ],
  leftEye: [
    { x: 0.333, y: 0.302 }, { x: 0.350, y: 0.291 }, { x: 0.376, y: 0.288 }, { x: 0.401, y: 0.294 },
    { x: 0.414, y: 0.303 }, { x: 0.400, y: 0.315 }, { x: 0.376, y: 0.319 }, { x: 0.351, y: 0.315 },
  ],
  rightEye: [
    { x: 0.505, y: 0.302 }, { x: 0.522, y: 0.291 }, { x: 0.548, y: 0.288 }, { x: 0.574, y: 0.294 },
    { x: 0.587, y: 0.303 }, { x: 0.573, y: 0.315 }, { x: 0.548, y: 0.319 }, { x: 0.523, y: 0.315 },
  ],
  leftBrow: [{ x: 0.326, y: 0.282 }, { x: 0.35, y: 0.269 }, { x: 0.378, y: 0.266 }, { x: 0.404, y: 0.273 }, { x: 0.418, y: 0.284 }],
  rightBrow: [{ x: 0.501, y: 0.283 }, { x: 0.519, y: 0.271 }, { x: 0.548, y: 0.265 }, { x: 0.577, y: 0.271 }, { x: 0.594, y: 0.284 }],
  lipsOuter: [
    { x: 0.410, y: 0.440 }, { x: 0.428, y: 0.432 }, { x: 0.451, y: 0.428 }, { x: 0.476, y: 0.432 },
    { x: 0.495, y: 0.438 }, { x: 0.515, y: 0.432 }, { x: 0.540, y: 0.429 }, { x: 0.566, y: 0.437 },
    { x: 0.584, y: 0.444 }, { x: 0.567, y: 0.454 }, { x: 0.542, y: 0.462 }, { x: 0.515, y: 0.465 },
    { x: 0.493, y: 0.465 }, { x: 0.468, y: 0.461 }, { x: 0.443, y: 0.454 }, { x: 0.423, y: 0.448 },
  ],
  lipsInner: [
    { x: 0.431, y: 0.441 }, { x: 0.452, y: 0.438 }, { x: 0.477, y: 0.439 }, { x: 0.495, y: 0.444 },
    { x: 0.515, y: 0.439 }, { x: 0.541, y: 0.439 }, { x: 0.563, y: 0.444 }, { x: 0.543, y: 0.451 },
    { x: 0.517, y: 0.455 }, { x: 0.494, y: 0.455 }, { x: 0.470, y: 0.452 }, { x: 0.446, y: 0.448 },
  ],
  leftCheek: { x: 0.365, y: 0.392 },
  rightCheek: { x: 0.635, y: 0.392 },
  leftEyeCenter: { x: 0.375, y: 0.303 },
  rightEyeCenter: { x: 0.55, y: 0.303 },
  mouthCenter: { x: 0.50, y: 0.445 },
  noseBridge: [{ x: 0.50, y: 0.31 }, { x: 0.50, y: 0.35 }, { x: 0.50, y: 0.385 }, { x: 0.50, y: 0.40 }],
};

async function downloadFaceModel(): Promise<Uint8Array> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
  try {
    const response = await fetch(FACE_MODEL, { mode: 'cors', credentials: 'omit', cache: 'force-cache', signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const modelBuffer = new Uint8Array(await response.arrayBuffer());
    if (modelBuffer.byteLength < 100_000) throw new Error('Berkas model wajah tidak lengkap.');
    return modelBuffer;
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'kesalahan jaringan';
    throw new Error(`Model rias wajah belum dapat dimuat: ${detail}. Foto tetap lokal; coba lagi dengan koneksi stabil.`);
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function createFaceLandmarker(runningMode: 'IMAGE' | 'VIDEO' = 'IMAGE'): Promise<FaceLandmarker> {
  // Download the vision runtime only on demand, in parallel with the face model.
  const [modelBuffer, { FaceLandmarker, FilesetResolver }] = await Promise.all([
    downloadFaceModel(),
    import('@mediapipe/tasks-vision'),
  ]);

  const failures: string[] = [];
  for (const wasmRoot of WASM_ROOTS) {
    try {
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      const options = {
        baseOptions: { modelAssetBuffer: modelBuffer },
        runningMode,
        numFaces: 1,
        minFaceDetectionConfidence: 0.55,
        minFacePresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
        outputFaceBlendshapes: false,
      } as const;
      try {
        return await FaceLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'GPU' },
        });
      } catch {
        try {
          return await FaceLandmarker.createFromOptions(vision, options);
        } catch (error) {
          failures.push(`${new URL(wasmRoot).hostname}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    } catch (error) {
      failures.push(`${new URL(wasmRoot).hostname}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`Runtime rias wajah tidak dapat dijalankan pada perangkat ini. ${failures.join(' | ')}`);
}

export function detectFaceGeometry(
  landmarker: FaceLandmarker,
  image: HTMLCanvasElement | HTMLVideoElement,
): FaceGeometry | null {
  const result = image instanceof HTMLVideoElement
    ? landmarker.detectForVideo(image, performance.now())
    : landmarker.detect(image);
  return geometryFromFaceLandmarks(result.faceLandmarks[0] ?? []);
}

export function drawMakeupLayer(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  geometry: FaceGeometry,
  makeup: MakeupPalette,
  products: MakeupProduct[] = ['base', 'contour', 'blush', 'eyes', 'brows', 'lips', 'highlight'],
): void {
  const intensity = clamp(makeup.intensity, 0, 1);
  if (intensity <= 0 || products.length === 0) return;
  const activeProducts = new Set(products);
  const px = (point: FacePoint) => ({ x: point.x * width, y: point.y * height });
  const colorRgb = (hex: string) => {
    const sanitized = hex.replace('#', '');
    const normalized = sanitized.length === 3 ? sanitized.split('').map(char => `${char}${char}`).join('') : sanitized;
    const value = Number.parseInt(normalized, 16);
    return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
  };
  const rgba = (hex: string, alpha: number) => {
    const { r, g, b } = colorRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
  };
  const pathFrom = (points: FacePoint[], close = true) => {
    const path = new Path2D();
    points.forEach((point, index) => {
      const { x, y } = px(point);
      if (index === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    if (close) path.closePath();
    return path;
  };
  const distance = Math.hypot(
    (geometry.rightEyeCenter.x - geometry.leftEyeCenter.x) * width,
    (geometry.rightEyeCenter.y - geometry.leftEyeCenter.y) * height,
  );
  const eyeAngle = Math.atan2(
    (geometry.rightEyeCenter.y - geometry.leftEyeCenter.y) * height,
    (geometry.rightEyeCenter.x - geometry.leftEyeCenter.x) * width,
  );
  const ellipse = (center: FacePoint, radiusX: number, radiusY: number, hex: string, strength: number, angle = 0) => {
    const { x, y } = px(center);
    const rx = Math.max(1, distance * radiusX);
    const ry = Math.max(1, distance * radiusY);
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, rgba(hex, strength));
    gradient.addColorStop(0.55, rgba(hex, strength * 0.62));
    gradient.addColorStop(1, rgba(hex, 0));
    context.scale(rx, ry);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, 1, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  context.save();
  context.globalCompositeOperation = 'color';

  // User-chosen complexion tint; the product never estimates or labels skin tone.
  if (activeProducts.has('base')) {
    context.fillStyle = rgba(makeup.base, intensity * 0.13);
    context.fill(pathFrom(geometry.faceOval));
  }

  // Soft contour and blush gradients sit on cheek planes, scaled to inter-eye distance.
  if (activeProducts.has('contour')) {
    ellipse(geometry.leftCheek, 0.46, 0.23, makeup.contour, intensity * 0.18, eyeAngle);
    ellipse(geometry.rightCheek, 0.46, 0.23, makeup.contour, intensity * 0.18, eyeAngle);
  }
  if (activeProducts.has('blush')) {
    ellipse(geometry.leftCheek, 0.34, 0.18, makeup.blush, intensity * 0.44, eyeAngle);
    ellipse(geometry.rightCheek, 0.34, 0.18, makeup.blush, intensity * 0.44, eyeAngle);
  }

  if (activeProducts.has('eyes')) {
    ellipse(geometry.leftEyeCenter, 0.48, 0.19, makeup.eyes, intensity * 0.55, eyeAngle);
    ellipse(geometry.rightEyeCenter, 0.48, 0.19, makeup.eyes, intensity * 0.55, eyeAngle);
  }
  if (activeProducts.has('brows')) {
    const browWidth = Math.max(1, distance * 0.045);
    context.strokeStyle = rgba(makeup.brows, intensity * 0.72);
    context.lineWidth = browWidth;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke(pathFrom(geometry.leftBrow, false));
    context.stroke(pathFrom(geometry.rightBrow, false));
  }

  if (activeProducts.has('highlight')) {
    const cheekboneLift = Math.max(0.012, Math.abs(geometry.mouthCenter.y - geometry.leftEyeCenter.y) * 0.30);
    ellipse({ x: geometry.leftCheek.x, y: geometry.leftCheek.y - cheekboneLift }, 0.25, 0.09, makeup.highlight, intensity * 0.38, eyeAngle);
    ellipse({ x: geometry.rightCheek.x, y: geometry.rightCheek.y - cheekboneLift }, 0.25, 0.09, makeup.highlight, intensity * 0.38, eyeAngle);
    geometry.noseBridge.forEach((point, index) => {
      if (index % 2 === 0) ellipse(point, 0.10, 0.10, makeup.highlight, intensity * 0.20, eyeAngle);
    });
  }

  context.restore();

  if (activeProducts.has('lips')) {
    // Cut the inner lip area out on a temporary layer so teeth are not tinted.
    const lipLayer = document.createElement('canvas');
    lipLayer.width = width;
    lipLayer.height = height;
    const lipContext = lipLayer.getContext('2d');
    if (!lipContext) return;
    lipContext.fillStyle = rgba(makeup.lips, intensity * 0.82);
    lipContext.fill(pathFrom(geometry.lipsOuter));
    lipContext.globalCompositeOperation = 'destination-out';
    lipContext.fill(pathFrom(geometry.lipsInner));
    context.save();
    context.globalCompositeOperation = 'color';
    context.drawImage(lipLayer, 0, 0);
    context.restore();
  }
}

export function renderMakeupOnPhoto(
  canvas: HTMLCanvasElement,
  geometry: FaceGeometry,
  makeup: MakeupPalette,
  products?: MakeupProduct[],
): void {
  const context = canvas.getContext('2d');
  if (!context || !canvas.width || !canvas.height) return;
  drawMakeupLayer(context, canvas.width, canvas.height, geometry, makeup, products);
}

export function clearMakeupCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
}
