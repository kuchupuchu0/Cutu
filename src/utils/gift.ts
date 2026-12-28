import { MONTHS } from '../constants/giftOptions';
import type { GiftDraft } from '../types/gift';

export interface TogetherStats {
  days: number;
  months: number;
  years: number;
  label: string;
}

export function calculateDaysTogether(
  startMonth: string,
  startYear: string,
  now: Date = new Date()
): TogetherStats | null {
  const monthIdx = MONTHS.indexOf(startMonth);
  const yearNum = Number.parseInt(startYear, 10);
  if (monthIdx === -1 || Number.isNaN(yearNum) || yearNum < 1950 || yearNum > 2100) {
    return null;
  }

  const start = new Date(yearNum, monthIdx, 1);
  if (start.getTime() > now.getTime()) {
    return {
      days: 0,
      months: 0,
      years: 0,
      label: `together since ${startMonth} ${startYear}`,
    };
  }

  const diffMs = now.getTime() - start.getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const totalMonths = (now.getFullYear() - yearNum) * 12 + (now.getMonth() - monthIdx);
  const years = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;

  return {
    days,
    months: remMonths,
    years,
    label: `together since ${startMonth} ${startYear}`,
  };
}

export function validatePin(pin: string, expectedLength: 4 | 6): boolean {
  const digitsOnly = pin.replace(/\D/g, '');
  return digitsOnly.length === expectedLength;
}

export function checkPinMatch(entered: string, expected: string): boolean {
  if (!expected) return true;
  return entered.trim() === expected.trim();
}

export function canProceedStep(step: number, draft: GiftDraft): boolean {
  if (step === 1) {
    return draft.herName.trim().length > 0 && draft.yourName.trim().length > 0;
  }
  if (step === 7) {
    return validatePin(draft.pin, draft.pinLength);
  }
  return true;
}

export function toggleBoundedItem(list: string[], item: string, max: number = 6): string[] {
  const clean = item.trim();
  if (!clean) return list;
  if (list.includes(clean)) {
    return list.filter((entry) => entry !== clean);
  }
  if (list.length >= max) {
    return list;
  }
  return [...list, clean];
}

export function addCustomBoundedItem(list: string[], raw: string, max: number = 6): string[] {
  const clean = raw.trim();
  if (!clean || list.length >= max || list.includes(clean)) {
    return list;
  }
  return [...list, clean];
}

export function getShuffledPuzzleOrder(size: number = 9, seed?: number): number[] {
  const arr = Array.from({ length: size }, (_, i) => i);
  if (seed !== undefined) {
    // Deterministic Fisher-Yates shuffle for predictable tests and initial scramble
    let state = seed >>> 0;
    const next = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } else {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  if (isPuzzleSolved(arr) && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function isPuzzleSolved(order: number[]): boolean {
  return order.every((value, idx) => value === idx);
}

export function swapPuzzleTiles(order: number[], a: number, b: number): number[] {
  if (a === b || a < 0 || b < 0 || a >= order.length || b >= order.length) {
    return order;
  }
  const copy = [...order];
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Utf8(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeGiftDraft(draft: GiftDraft): string {
  // Exclude large binary payloads from shareable URL hash to keep links compact
  const compact = {
    hn: draft.herName,
    yn: draft.yourName,
    fl: draft.firstLine,
    oc: draft.occasion,
    rl: draft.relation,
    vb: draft.vibe,
    sm: draft.startMonth,
    sy: draft.startYear,
    rs: draft.reasons,
    lt: draft.letter,
    sl: draft.seal,
    st: draft.sticker,
    pr: draft.promises,
    pl: draft.pinLength,
    pn: draft.pin,
    ph: draft.pinHint,
  };
  return toBase64Utf8(JSON.stringify(compact));
}

export function decodeGiftDraft(hash: string): Partial<GiftDraft> | null {
  try {
    const match = hash.match(/gift=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    const raw = JSON.parse(fromBase64Utf8(match[1]));
    if (!raw || typeof raw !== 'object') return null;
    return {
      herName: typeof raw.hn === 'string' ? raw.hn : '',
      yourName: typeof raw.yn === 'string' ? raw.yn : '',
      firstLine: typeof raw.fl === 'string' ? raw.fl : 'I was thinking about you.',
      occasion: raw.oc ?? 'just',
      relation: raw.rl ?? 'gf',
      vibe: raw.vb ?? 'soft',
      startMonth: typeof raw.sm === 'string' ? raw.sm : '',
      startYear: typeof raw.sy === 'string' ? raw.sy : '',
      reasons: Array.isArray(raw.rs) ? raw.rs.slice(0, 6) : [],
      letter: typeof raw.lt === 'string' ? raw.lt : '',
      seal: raw.sl ?? 'heart',
      sticker: raw.st ?? 'love',
      promises: Array.isArray(raw.pr) ? raw.pr.slice(0, 6) : [],
      pinLength: raw.pl === 6 ? 6 : 4,
      pin: typeof raw.pn === 'string' ? raw.pn : '',
      pinHint: typeof raw.ph === 'string' ? raw.ph : '',
    };
  } catch {
    return null;
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export async function compressImageFile(file: File, maxSize: number = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode photo.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
