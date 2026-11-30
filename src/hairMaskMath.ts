const MASK_LOW = 0.22;
const MASK_HIGH = 0.72;
const MAX_OVERLAY_ALPHA = 0.84;
const TEMPORAL_BLEND = 0.58;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Return the next alpha byte for a pixel in the hair mask. `previousAlpha` and
 * `confidence` are normalized values between 0 and 1; category 1 is hair.
 */
export function calculateHairMaskAlphaByte(
  previousAlpha: number,
  category: number,
  confidence?: number,
): number {
  // Confidence masks contain probabilities for every class. Do not let a high
  // hair probability recolor skin/background when the segmenter's winning class
  // says that pixel is not hair.
  const target = category !== 1
    ? 0
    : confidence === undefined
      ? MAX_OVERLAY_ALPHA
      : smoothstep(MASK_LOW, MASK_HIGH, confidence) * MAX_OVERLAY_ALPHA;
  const alpha = previousAlpha === 0 && target > 0
    ? target
    : previousAlpha * (1 - TEMPORAL_BLEND) + target * TEMPORAL_BLEND;

  return Math.round(alpha * 255);
}
