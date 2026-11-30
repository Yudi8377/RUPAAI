import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ImageSegmenter } from '@mediapipe/tasks-vision';

vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks: vi.fn() },
  ImageSegmenter: { createFromOptions: vi.fn() },
}));

import { clearHairOverlay, renderHairColor, renderHairPhotoColor, segmentHairPhoto } from './hairVision';

type TestImageData = { data: Uint8ClampedArray; width: number; height: number };
type TestCanvasContext = {
  clearRect: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  putImageData: ReturnType<typeof vi.fn>;
  save: ReturnType<typeof vi.fn>;
  restore: ReturnType<typeof vi.fn>;
  translate: ReturnType<typeof vi.fn>;
  scale: ReturnType<typeof vi.fn>;
  filter: string;
  globalCompositeOperation: string;
  fillStyle: string;
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: string;
};

function createCanvasContext(): TestCanvasContext {
  return {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    putImageData: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    filter: 'none',
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  };
}

function createCanvas(context: TestCanvasContext) {
  return {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context as unknown as CanvasRenderingContext2D),
  } as unknown as HTMLCanvasElement;
}

afterEach(() => vi.unstubAllGlobals());

describe('hair-color canvas compositing', () => {
  it('feathers a confidence mask, composites the selected color, and closes each result', () => {
    const maskContext = createCanvasContext();
    const outputContext = createCanvasContext();
    const maskCanvas = createCanvas(maskContext);
    const outputCanvas = createCanvas(outputContext);
    const imageData = { data: new Uint8ClampedArray(2 * 4), width: 2, height: 1 };
    const video = { readyState: 2, videoWidth: 2, videoHeight: 1 } as HTMLVideoElement;
    const result = {
      categoryMask: {
        width: 2,
        height: 1,
        getAsUint8Array: () => new Uint8Array([1, 0]),
      },
      confidenceMasks: [undefined, {
        // Deliberately make the non-hair pixel's hair probability high; the
        // category mask must still prevent recoloring it.
        getAsFloat32Array: () => new Float32Array([0.9, 0.99]),
      }],
      close: vi.fn(),
    };
    const segmenter = { segmentForVideo: vi.fn(() => result) } as unknown as ImageSegmenter;

    vi.stubGlobal('HTMLMediaElement', { HAVE_CURRENT_DATA: 2 });
    vi.stubGlobal('ImageData', class {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.data = imageData.data;
        this.width = width;
        this.height = height;
        return imageData as ImageData;
      }
    });
    vi.stubGlobal('document', {
      createElement: vi.fn((tagName: string) => {
        expect(tagName).toBe('canvas');
        return maskCanvas;
      }),
    });

    renderHairColor(segmenter, video, outputCanvas, '#bd6841', 1234);

    expect(segmenter.segmentForVideo).toHaveBeenCalledWith(video, 1234);
    expect(maskContext.putImageData).toHaveBeenCalledWith(imageData, 0, 0);
    expect(Array.from(imageData.data)).toEqual([255, 255, 255, 214, 255, 255, 255, 0]);
    expect(outputCanvas.width).toBe(2);
    expect(outputCanvas.height).toBe(1);
    expect(outputContext.drawImage).toHaveBeenCalledWith(maskCanvas, 0, 0, 2, 1);
    expect(outputContext.filter).toBe('none');
    expect(outputContext.globalCompositeOperation).toBe('source-over');
    expect(outputContext.fillStyle).toBe('#bd6841');
    expect(outputContext.fillRect).toHaveBeenCalledWith(0, 0, 2, 1);
    expect(result.close).toHaveBeenCalledOnce();

    clearHairOverlay(outputCanvas);
    expect(outputContext.clearRect).toHaveBeenCalledWith(0, 0, 2, 1);
    expect(Array.from(imageData.data)).toEqual(new Array(8).fill(0));
  });

  it('copies a still-photo mask before closing MediaPipe resources', () => {
    const image = { width: 2, height: 1 } as HTMLCanvasElement;
    const categories = new Uint8Array([1, 0]);
    const confidences = new Float32Array([0.9, 0.05]);
    const result = {
      categoryMask: { width: 2, height: 1, getAsUint8Array: () => categories },
      confidenceMasks: [undefined, { getAsFloat32Array: () => confidences }],
      close: vi.fn(() => { categories.fill(0); confidences.fill(0); }),
    };
    const segmenter = { segment: vi.fn(() => result) } as unknown as ImageSegmenter;

    const mask = segmentHairPhoto(segmenter, image);

    expect(segmenter.segment).toHaveBeenCalledWith(image);
    expect(mask.categories).toEqual(new Uint8Array([1, 0]));
    expect(mask.confidences).toEqual(new Float32Array([0.9, 0.05]));
    expect(result.close).toHaveBeenCalledOnce();
  });

  it('recolors a still image from one saved mask without rerunning inference', () => {
    const maskContext = createCanvasContext();
    const outputContext = createCanvasContext();
    const maskCanvas = createCanvas(maskContext);
    const outputCanvas = createCanvas(outputContext);
    const imageData: TestImageData = { data: new Uint8ClampedArray(2 * 4), width: 2, height: 1 };
    const image = { width: 2, height: 1 } as HTMLCanvasElement;
    const mask = {
      width: 2,
      height: 1,
      categories: new Uint8Array([1, 0]),
      confidences: new Float32Array([0.9, 0.99]),
    };

    vi.stubGlobal('ImageData', class {
      constructor() { return imageData as ImageData; }
    });
    vi.stubGlobal('document', { createElement: vi.fn(() => maskCanvas) });

    renderHairPhotoColor(mask, image, outputCanvas, '#bd6841');
    renderHairPhotoColor(mask, image, outputCanvas, '#d5ae6b');

    expect(outputCanvas.width).toBe(2);
    expect(outputCanvas.height).toBe(1);
    expect(outputContext.drawImage).toHaveBeenNthCalledWith(1, image, 0, 0, 2, 1);
    expect(outputContext.drawImage).toHaveBeenNthCalledWith(2, maskCanvas, 0, 0, 2, 1);
    expect(outputContext.drawImage).toHaveBeenNthCalledWith(3, image, 0, 0, 2, 1);
    expect(outputContext.drawImage).toHaveBeenNthCalledWith(4, maskCanvas, 0, 0, 2, 1);
    expect(outputContext.globalCompositeOperation).toBe('source-over');
    expect(maskContext.fillStyle).toBe('#d5ae6b');
    expect(Array.from(imageData.data)).toEqual([255, 255, 255, 214, 255, 255, 255, 0]);
  });

  it('falls back to the category mask when confidence masks are unavailable', () => {
    const maskContext = createCanvasContext();
    const outputContext = createCanvasContext();
    const maskCanvas = createCanvas(maskContext);
    const outputCanvas = createCanvas(outputContext);
    const imageData = { data: new Uint8ClampedArray(2 * 4), width: 2, height: 1 };
    const result = {
      categoryMask: {
        width: 2,
        height: 1,
        getAsUint8Array: () => new Uint8Array([1, 0]),
      },
      close: vi.fn(),
    };

    vi.stubGlobal('HTMLMediaElement', { HAVE_CURRENT_DATA: 2 });
    vi.stubGlobal('ImageData', class {
      constructor() { return imageData as ImageData; }
    });
    vi.stubGlobal('document', { createElement: vi.fn(() => maskCanvas) });

    renderHairColor(
      { segmentForVideo: vi.fn(() => result) } as unknown as ImageSegmenter,
      { readyState: 2, videoWidth: 2, videoHeight: 1 } as HTMLVideoElement,
      outputCanvas,
      '#5a3829',
      5678,
    );

    expect(Array.from(imageData.data)).toEqual([255, 255, 255, 214, 255, 255, 255, 0]);
    expect(result.close).toHaveBeenCalledOnce();
  });
});
