import { describe, expect, it } from 'vitest';
import { calculateHairMaskAlphaByte } from './hairMaskMath';

describe('calculateHairMaskAlphaByte', () => {
  it('keeps background pixels transparent and fades existing hair pixels away', () => {
    expect(calculateHairMaskAlphaByte(0, 0, 0.1)).toBe(0);
    expect(calculateHairMaskAlphaByte(0.8, 0, 0.1)).toBe(Math.round(0.8 * 0.42 * 255));
  });

  it('requires the hair category even when the hair confidence score is high', () => {
    expect(calculateHairMaskAlphaByte(0, 0, 1)).toBe(0);
    expect(calculateHairMaskAlphaByte(0, 1, 1)).toBe(Math.round(0.84 * 255));
    expect(calculateHairMaskAlphaByte(0, 1, 0)).toBe(0);
  });

  it('softens boundary confidence and blends successive frames', () => {
    expect(calculateHairMaskAlphaByte(0, 1, 0.22)).toBe(0);
    expect(calculateHairMaskAlphaByte(0, 1, 0.47)).toBe(Math.round(0.42 * 255));
    expect(calculateHairMaskAlphaByte(0.5, 1, 1)).toBe(Math.round((0.5 * 0.42 + 0.84 * 0.58) * 255));
  });

  it('retains full-confidence category-mask behavior when confidence is unavailable', () => {
    expect(calculateHairMaskAlphaByte(0, 1)).toBe(Math.round(0.84 * 255));
    expect(calculateHairMaskAlphaByte(0, 0)).toBe(0);
  });
});
