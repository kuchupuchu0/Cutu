import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCustomBoundedItem,
  calculateDaysTogether,
  canProceedStep,
  checkPinMatch,
  decodeGiftDraft,
  encodeGiftDraft,
  formatDuration,
  getShuffledPuzzleOrder,
  isPuzzleSolved,
  swapPuzzleTiles,
  toggleBoundedItem,
  validatePin,
} from './gift';
import { DEMO_DRAFT, INITIAL_DRAFT } from '../constants/giftOptions';

test('calculateDaysTogether returns accurate elapsed days and label', () => {
  const now = new Date(2026, 1, 1); // Feb 1, 2026
  const stats = calculateDaysTogether('February', '2024', now);
  assert.ok(stats);
  assert.equal(stats.days, 731); // 2024 is leap year: 366 + 365
  assert.equal(stats.years, 2);
  assert.equal(stats.months, 0);
  assert.equal(stats.label, 'together since February 2024');
});

test('calculateDaysTogether handles missing or future dates gracefully', () => {
  assert.equal(calculateDaysTogether('', '2024', new Date(2026, 0, 1)), null);
  const future = calculateDaysTogether('December', '2028', new Date(2026, 0, 1));
  assert.ok(future);
  assert.equal(future.days, 0);
});

test('PIN validation and matching work for 4 and 6 digits', () => {
  assert.equal(validatePin('1402', 4), true);
  assert.equal(validatePin('140', 4), false);
  assert.equal(validatePin('140299', 6), true);
  assert.equal(validatePin('1402', 6), false);
  assert.equal(checkPinMatch('1402', '1402'), true);
  assert.equal(checkPinMatch('0000', '1402'), false);
});

test('wizard step validation enforces names and PIN', () => {
  assert.equal(canProceedStep(1, INITIAL_DRAFT), false);
  assert.equal(canProceedStep(1, DEMO_DRAFT), true);
  assert.equal(canProceedStep(3, INITIAL_DRAFT), true);
  assert.equal(canProceedStep(7, { ...DEMO_DRAFT, pin: '12' }), false);
  assert.equal(canProceedStep(7, { ...DEMO_DRAFT, pin: '1402' }), true);
});

test('bounded item selection enforces maximum of 5 items', () => {
  let list: string[] = [];
  for (let i = 1; i <= 6; i++) {
    list = addCustomBoundedItem(list, `Reason ${i}`, 5);
  }
  assert.equal(list.length, 5);
  list = toggleBoundedItem(list, 'Reason 3', 5);
  assert.equal(list.length, 4);
  assert.equal(list.includes('Reason 3'), false);
});

test('puzzle shuffle is always unsolved and swap restores target state', () => {
  const shuffled = getShuffledPuzzleOrder(9, 42);
  assert.equal(shuffled.length, 9);
  assert.equal(isPuzzleSolved(shuffled), false);
  const solved = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const broken = swapPuzzleTiles(solved, 0, 1);
  assert.equal(isPuzzleSolved(broken), false);
  const fixed = swapPuzzleTiles(broken, 0, 1);
  assert.equal(isPuzzleSolved(fixed), true);
});

test('encodeGiftDraft and decodeGiftDraft round-trip UTF-8 names and content', () => {
  const sample = {
    ...DEMO_DRAFT,
    herName: 'अनन्या',
    pinHint: 'First coffee ☕',
  };
  const hash = `#gift=${encodeGiftDraft(sample)}`;
  const decoded = decodeGiftDraft(hash);
  assert.ok(decoded);
  assert.equal(decoded.herName, 'अनन्या');
  assert.equal(decoded.yourName, 'Rohan');
  assert.equal(decoded.pin, '1402');
  assert.equal(decoded.pinHint, 'First coffee ☕');
  assert.deepEqual(decoded.promises, sample.promises);
});

test('formatDuration formats seconds as mm:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(9), '0:09');
  assert.equal(formatDuration(45), '0:45');
  assert.equal(formatDuration(65), '1:05');
});
