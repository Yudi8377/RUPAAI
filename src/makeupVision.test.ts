import { describe, expect, it } from 'vitest';
import { clamp, DEMO_FACE_GEOMETRY, geometryFromFaceLandmarks } from './makeupVision';

function fakeLandmarks(count = 478) {
  return Array.from({ length: count }, (_, index) => ({
    x: (index % 31) / 30,
    y: Math.floor(index / 31) / 16,
    z: 0,
    visibility: 1,
  }));
}

describe('makeup face geometry', () => {
  it('maps MediaPipe landmark arrays into normalized makeup regions', () => {
    const geometry = geometryFromFaceLandmarks(fakeLandmarks());

    expect(geometry).not.toBeNull();
    expect(geometry?.faceOval).toHaveLength(36);
    expect(geometry?.leftEye).toHaveLength(16);
    expect(geometry?.rightEye).toHaveLength(16);
    expect(geometry?.lipsOuter).toHaveLength(22);
    expect(geometry?.lipsInner).toHaveLength(20);
    expect(geometry?.leftCheek.x).toBeGreaterThanOrEqual(0);
    expect(geometry?.leftCheek.x).toBeLessThanOrEqual(1);
    expect(geometry?.rightCheek.y).toBeGreaterThanOrEqual(0);
    expect(geometry?.rightCheek.y).toBeLessThanOrEqual(1);
  });

  it('rejects incomplete landmark results instead of painting guessed regions', () => {
    expect(geometryFromFaceLandmarks(fakeLandmarks(100))).toBeNull();
  });

  it('provides a separate fixed geometry only for the built-in editorial demo', () => {
    expect(DEMO_FACE_GEOMETRY.lipsOuter.length).toBeGreaterThan(10);
    expect(DEMO_FACE_GEOMETRY.leftEyeCenter.x).toBeCloseTo(0.375);
    expect(DEMO_FACE_GEOMETRY.rightEyeCenter.x).toBeGreaterThan(DEMO_FACE_GEOMETRY.leftEyeCenter.x);
  });

  it('clamps effect intensity and coordinates into safe normalized bounds', () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(1.5, 0, 1)).toBe(1);
    expect(clamp(0.6, 0, 1)).toBe(0.6);
  });
});
