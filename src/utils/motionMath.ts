export const AUDIO_DUCK_CONFIG = {
  synthNormalGain: 1.0,
  synthDuckedGain: 0.14,
  synthNormalCutoffHz: 2400,
  synthDuckedCutoffHz: 1320,
  customNormalVolume: 0.42,
  customDuckedVolume: 0.07,
  fadeDownMs: 480,
  fadeUpMs: 960,
} as const;

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const inv = 1 - clamped;
  return 1 - inv * inv * inv;
}

export function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * clamped);
}

/**
 * Smooth volume fade between start and target over durationMs.
 * Uses a gentle sine curve so background music lowers and returns naturally.
 */
export function computeFadeVolume(
  startVol: number,
  targetVol: number,
  elapsedMs: number,
  durationMs: number,
): number {
  if (durationMs <= 0) return targetVol;
  const p = Math.max(0, Math.min(1, elapsedMs / durationMs));
  const eased = easeInOutSine(p);
  return Math.max(0, Math.min(1, startVol + (targetVol - startVol) * eased));
}

/**
 * Elastic rubber-band clamp keeping the bouquet centered while still
 * allowing a lush, tactile horizontal sway left and right.
 */
export function rubberClamp(rawDx: number, maxOffset: number): number {
  if (maxOffset <= 0) return 0;
  const sign = rawDx < 0 ? -1 : 1;
  const abs = Math.abs(rawDx);
  // Linear near center for direct hand-feel, smoothly asymptotic near maxOffset
  const scaled = maxOffset * (1 - Math.exp(-abs / (maxOffset * 0.85)));
  return sign * scaled;
}

export interface BouquetPose {
  translateX: number;
  translateY: number;
  rotateDeg: number;
  shadowX: number;
  shadowScaleX: number;
  shadowOpacity: number;
  contactShadowX: number;
  contactShadowScaleX: number;
  bloomParallaxX: number;
  ginghamParallaxX: number;
  cardSwingDeg: number;
}

/**
 * Computes coupled 2.5D pose for the bouquet assembly, its layered flowers,
 * hanging note tag, and grounded ambient/contact shadows.
 */
export function computeBouquetPose(offsetX: number, velocityX = 0): BouquetPose {
  const absNorm = Math.min(1, Math.abs(offsetX) / 84);
  const rotateDeg = offsetX * 0.175;
  // Tiny upward arc as the bouquet pivots in hand
  const liftY = -absNorm * absNorm * 8.5;
  // Shadow slides slightly wider than the cone base and stretches with tilt
  const shadowX = offsetX * 1.18 + rotateDeg * 0.55;
  const shadowScaleX = 1 + absNorm * 0.2;
  const shadowOpacity = Math.max(0.66, 1 - absNorm * 0.24);
  const contactShadowX = offsetX * 1.04;
  const contactShadowScaleX = 1 + absNorm * 0.12;
  // Inner blooms lag subtly outward; back gingham lags softly behind
  const bloomParallaxX = offsetX * 0.14;
  const ginghamParallaxX = -offsetX * 0.11;
  // Hanging tag swings playfully with inertia from horizontal motion
  const rawSwing = -rotateDeg * 0.72 - velocityX * 0.014;
  const cardSwingDeg = Math.max(-24, Math.min(24, rawSwing));

  return {
    translateX: offsetX,
    translateY: liftY,
    rotateDeg,
    shadowX,
    shadowScaleX,
    shadowOpacity,
    contactShadowX,
    contactShadowScaleX,
    bloomParallaxX,
    ginghamParallaxX,
    cardSwingDeg,
  };
}

export interface SpringState {
  x: number;
  v: number;
}

/**
 * Semi-implicit Euler damped harmonic spring step for silky release bounce-back.
 */
export function stepSpring(
  state: SpringState,
  targetX: number,
  dtSec: number,
  stiffness = 190,
  damping = 17,
): SpringState {
  const safeDt = Math.max(0.001, Math.min(0.032, dtSec));
  const accel = (targetX - state.x) * stiffness - state.v * damping;
  const v = state.v + accel * safeDt;
  const x = state.x + v * safeDt;
  return { x, v };
}
