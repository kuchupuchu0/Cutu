import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_DUCK_CONFIG,
  computeBouquetPose,
  computeFadeVolume,
  rubberClamp,
  stepSpring,
} from './motionMath';

test('computeFadeVolume smoothly ducks down and restores back up', () => {
  const start = AUDIO_DUCK_CONFIG.customNormalVolume;
  const ducked = AUDIO_DUCK_CONFIG.customDuckedVolume;
  const midDown = computeFadeVolume(start, ducked, AUDIO_DUCK_CONFIG.fadeDownMs / 2, AUDIO_DUCK_CONFIG.fadeDownMs);
  assert.ok(midDown < start && midDown > ducked, `Expected mid duck volume between ${ducked} and ${start}, got ${midDown}`);
  assert.equal(computeFadeVolume(start, ducked, 0, AUDIO_DUCK_CONFIG.fadeDownMs), start);
  assert.equal(computeFadeVolume(start, ducked, AUDIO_DUCK_CONFIG.fadeDownMs + 200, AUDIO_DUCK_CONFIG.fadeDownMs), ducked);

  const midUp = computeFadeVolume(ducked, start, AUDIO_DUCK_CONFIG.fadeUpMs / 2, AUDIO_DUCK_CONFIG.fadeUpMs);
  assert.ok(midUp > ducked && midUp < start);
  assert.equal(computeFadeVolume(ducked, start, AUDIO_DUCK_CONFIG.fadeUpMs, AUDIO_DUCK_CONFIG.fadeUpMs), start);
});

test('rubberClamp keeps bouquet near center with symmetric elastic resistance', () => {
  const max = 82;
  assert.equal(rubberClamp(0, max), 0);
  const smallRight = rubberClamp(20, max);
  const hugeRight = rubberClamp(800, max);
  const hugeLeft = rubberClamp(-800, max);
  assert.ok(smallRight > 0 && smallRight < 25);
  assert.ok(hugeRight > 60 && hugeRight <= max);
  assert.equal(Math.round(hugeLeft * 1000), -Math.round(hugeRight * 1000));
});

test('computeBouquetPose couples shadow shift, tilt, and tag swing to horizontal sway', () => {
  const center = computeBouquetPose(0, 0);
  assert.equal(center.translateX, 0);
  assert.equal(center.shadowX, 0);
  assert.equal(center.rotateDeg, 0);

  const right = computeBouquetPose(45, 180);
  assert.ok(right.rotateDeg > 0);
  assert.ok(right.shadowX > right.translateX * 0.9);
  assert.ok(right.shadowScaleX > 1);
  assert.ok(right.shadowOpacity < 1);
  assert.ok(right.translateY < 0);
  assert.ok(right.cardSwingDeg < 0);

  const left = computeBouquetPose(-45, -180);
  assert.ok(left.rotateDeg < 0);
  assert.ok(left.shadowX < 0);
  assert.ok(left.cardSwingDeg > 0);
});

test('stepSpring smoothly settles back to center without exploding', () => {
  let state = { x: 64, v: 0 };
  for (let i = 0; i < 160; i++) {
    state = stepSpring(state, 0, 1 / 60);
  }
  assert.ok(Math.abs(state.x) < 0.25, `Expected settled x near 0, got ${state.x}`);
  assert.ok(Math.abs(state.v) < 0.5, `Expected settled v near 0, got ${state.v}`);
});
