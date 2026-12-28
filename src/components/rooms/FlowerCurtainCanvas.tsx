import { useEffect, useRef, useState } from 'react';
import { ASSETS } from '../../constants/giftOptions';

type FlowerKind = 'peony' | 'rose' | 'cosmos';

type CurtainBloom = {
  x: number;
  y: number;
  sizeFactor: number;
  kind: FlowerKind;
  delayMs: number;
  r0: number;
  r1: number;
  r2: number;
  half: 'l' | 'r';
};

/**
 * Generates ONE continuous full-screen brick-aligned floral carpet spanning 0..vw,
 * then assigns every WHOLE flower intact to either the left or right parting canvas.
 * With inner bleed padding on each canvas, ZERO flowers are ever sliced down the center seam.
 */
function buildFullCurtainBlooms(vw: number, vh: number, cols: number): {
  left: CurtainBloom[];
  right: CurtainBloom[];
  baseSize: number;
  maxDelay: number;
} {
  const kinds: ReadonlyArray<FlowerKind> = ['peony', 'rose', 'cosmos'];
  let s = 2719;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const cellW = vw / cols;
  const targetRowPitch = Math.max(cellW * 0.72, 92);
  const rows = Math.max(6, Math.ceil(vh / targetRowPitch) + 1);
  const cellH = vh / Math.max(1, rows - 1);
  const baseSize = Math.max(cellW * 1.44, cellH * 1.56);
  const centerX = vw / 2;

  const left: CurtainBloom[] = [];
  const right: CurtainBloom[] = [];
  let maxDelay = 0;

  // Build from bottom row to top row so overlapping flowers stack cleanly upward
  for (let row = rows - 1; row >= 0; row--) {
    const y = rows <= 1 ? vh / 2 : (row / (rows - 1)) * vh;
    const isOddRow = row % 2 === 1;
    const rowCols = isOddRow ? cols + 1 : cols;
    const rowOrderFromBottom = rows - 1 - row;

    for (let col = 0; col < rowCols; col++) {
      const x = isOddRow ? col * cellW : (col + 0.5) * cellW;
      const half: 'l' | 'r' = x < centerX - 1
        ? 'l'
        : x > centerX + 1
          ? 'r'
          : (row % 2 === 0 ? 'l' : 'r');

      const kind = kinds[(row * 2 + col) % kinds.length];
      const baseRot = ((rand() - 0.5) * 24 * Math.PI) / 180;
      const slightJitter = (rand() - 0.5) * 50;
      const distFromCenter = Math.abs(x - centerX) / (vw / 2);
      const delayMs = Math.max(0, rowOrderFromBottom * 140 + distFromCenter * 95 + slightJitter);
      if (delayMs > maxDelay) maxDelay = delayMs;

      const bloom: CurtainBloom = {
        x,
        y,
        sizeFactor: 0.98 + rand() * 0.08,
        kind,
        delayMs,
        r0: baseRot - (16 * Math.PI) / 180,
        r1: baseRot + (4 * Math.PI) / 180,
        r2: baseRot,
        half,
      };
      if (half === 'l') left.push(bloom);
      else right.push(bloom);
    }
  }

  return { left, right, baseSize, maxDelay };
}

function easeOutCubic(t: number): number {
  const u = 1 - t;
  return 1 - u * u * u;
}

function easeOutBackSoft(t: number): number {
  const c1 = 0.72;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Pre-bake each flower image with a delicate soft shadow once so per-frame blitting costs zero blur/filter GPU time. */
function bakeFlowerSprite(img: HTMLImageElement, targetPx: number): HTMLCanvasElement {
  const pad = Math.round(targetPx * 0.12);
  const side = targetPx + pad * 2;
  const c = document.createElement('canvas');
  c.width = side;
  c.height = side;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.save();
  ctx.shadowColor = 'rgba(92, 32, 54, 0.18)';
  ctx.shadowBlur = Math.round(targetPx * 0.065);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.round(targetPx * 0.025);
  ctx.drawImage(img, pad, pad, targetPx, targetPx);
  ctx.restore();
  return c;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => undefined).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = reject;
    img.src = src;
  });
}

interface FlowerCurtainCanvasProps {
  onComplete: () => void;
}

/**
 * Silky 60fps dual-canvas watercolor flower curtain.
 * One seamless brick-grid floral carpet with whole uncut flowers bleeding naturally across the center
 * (zero visible vertical seam!), cascading gently bottom-to-top, then parting left & right on GPU canvases.
 */
export function FlowerCurtainCanvas({ onComplete }: FlowerCurtainCanvasProps) {
  const leftRef = useRef<HTMLCanvasElement | null>(null);
  const rightRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [splitting, setSplitting] = useState(false);

  useEffect(() => {
    const leftCanvas = leftRef.current;
    const rightCanvas = rightRef.current;
    if (!leftCanvas || !rightCanvas) return;
    const lctx = leftCanvas.getContext('2d');
    const rctx = rightCanvas.getContext('2d');
    if (!lctx || !rctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = window.setTimeout(() => onCompleteRef.current(), 120);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;
    let rafId = 0;
    let splitTimer = 0;
    let doneTimer = 0;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPhone = vw < 640;
    const isTablet = vw >= 640 && vw < 1024;
    const dpr = Math.min(window.devicePixelRatio || 1, isPhone || isTablet ? 1.25 : 1.5);

    // Total full-width columns (even numbers keep balanced left/right curtains)
    const cols = isPhone ? 4 : isTablet ? 6 : 10;
    const { left: leftBlooms, right: rightBlooms, baseSize, maxDelay } = buildFullCurtainBlooms(vw, vh, cols);

    // Inner bleed allows center blooms to render 100% WHOLE with rounded petals overlapping naturally
    const halfW = Math.ceil(vw / 2);
    const bleed = Math.ceil(baseSize * 0.85);
    const canvasW = halfW + bleed;
    const fullH = vh;

    leftCanvas.width = Math.round(canvasW * dpr);
    leftCanvas.height = Math.round(fullH * dpr);
    leftCanvas.style.width = `${canvasW}px`;
    leftCanvas.style.height = `${fullH}px`;
    leftCanvas.style.left = '0px';

    rightCanvas.width = Math.round(canvasW * dpr);
    rightCanvas.height = Math.round(fullH * dpr);
    rightCanvas.style.width = `${canvasW}px`;
    rightCanvas.style.height = `${fullH}px`;
    rightCanvas.style.right = '0px';

    const rightOffsetX = vw - canvasW; // aligns right canvas coordinate system with global 0..vw
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spritePx = Math.min(340, Math.round(baseSize * dpr));
    const FALL_DUR = 1320;
    const maxBloomEnd = maxDelay + FALL_DUR;
    const HOLD_AT_MS = maxBloomEnd + 680;
    const SPLIT_DUR = 1750;

    Promise.all([
      loadImg(ASSETS.bloomPeony),
      loadImg(ASSETS.bloomRose),
      loadImg(ASSETS.bloomCosmos),
    ])
      .then(([peony, rose, cosmos]) => {
        if (cancelled) return;
        const sprites: Record<FlowerKind, HTMLCanvasElement> = {
          peony: bakeFlowerSprite(peony, spritePx),
          rose: bakeFlowerSprite(rose, spritePx),
          cosmos: bakeFlowerSprite(cosmos, spritePx),
        };

        const drawHalf = (
          ctx: CanvasRenderingContext2D,
          blooms: CurtainBloom[],
          elapsed: number,
          offsetX: number,
        ) => {
          ctx.clearRect(0, 0, canvasW, fullH);
          for (let i = 0; i < blooms.length; i++) {
            const b = blooms[i];
            const raw = (elapsed - b.delayMs) / FALL_DUR;
            if (raw <= 0) continue;
            const p = raw >= 1 ? 1 : raw;

            const alpha = p >= 0.2 ? 1 : easeOutCubic(p / 0.2);
            const drop = p < 0.85 ? easeOutCubic(p / 0.85) : 1;
            const settleY = p < 0.85 ? 0 : (1 - easeOutCubic((p - 0.85) / 0.15)) * 7;
            const startOffset = -(fullH * 0.92 + baseSize * 0.6);
            const y = b.y + (1 - drop) * startOffset + settleY;
            const x = b.x - offsetX;

            let rot: number;
            let scale: number;
            if (p < 0.85) {
              const k = easeOutCubic(p / 0.85);
              rot = b.r0 + (b.r1 - b.r0) * k;
              scale = 0.88 + 0.14 * k;
            } else {
              const k = Math.min(1, easeOutBackSoft((p - 0.85) / 0.15));
              rot = b.r1 + (b.r2 - b.r1) * k;
              scale = 1.02 - 0.02 * k;
            }

            // Sprite padding compensation (1 / 0.806 ≈ 1.24)
            const drawSide = baseSize * 1.24 * b.sizeFactor * scale;
            const halfSide = drawSide / 2;
            const sprite = sprites[b.kind];

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y);
            ctx.rotate(rot);
            ctx.drawImage(sprite, -halfSide, -halfSide, drawSide, drawSide);
            ctx.restore();
          }
        };

        const start = performance.now();

        const tick = (now: number) => {
          if (cancelled) return;
          const elapsed = now - start;
          drawHalf(lctx, leftBlooms, elapsed, 0);
          drawHalf(rctx, rightBlooms, elapsed, rightOffsetX);
          if (elapsed < maxBloomEnd + 60) {
            rafId = window.requestAnimationFrame(tick);
          }
        };

        rafId = window.requestAnimationFrame(tick);

        // Hold calmly once every bloom settles, then part both halves cleanly off-screen
        splitTimer = window.setTimeout(() => {
          if (cancelled) return;
          drawHalf(lctx, leftBlooms, maxBloomEnd + 100, 0);
          drawHalf(rctx, rightBlooms, maxBloomEnd + 100, rightOffsetX);
          if (rafId) window.cancelAnimationFrame(rafId);
          setSplitting(true);
          doneTimer = window.setTimeout(() => {
            if (!cancelled) onCompleteRef.current();
          }, SPLIT_DUR + 80);
        }, HOLD_AT_MS);
      })
      .catch(() => {
        if (!cancelled) onCompleteRef.current();
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (splitTimer) window.clearTimeout(splitTimer);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, []);

  const sparkles = [
    { l: '44%', d: '0s', s: '14px', c: '#f27c9c', dx: '-46px', dy: '-180px' },
    { l: '47%', d: '0.03s', s: '18px', c: '#ffd68c', dx: '-24px', dy: '-240px' },
    { l: '50%', d: '0.01s', s: '22px', c: '#ff96b6', dx: '0px', dy: '-280px' },
    { l: '53%', d: '0.04s', s: '16px', c: '#ffe3a8', dx: '26px', dy: '-230px' },
    { l: '56%', d: '0.02s', s: '14px', c: '#f48ea9', dx: '48px', dy: '-175px' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 overflow-hidden bg-cream-room select-none"
      aria-hidden="true"
    >
      {/* Warm embossed cream paper room sits underneath so parting curtains reveal it instantly */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none opacity-65">
        <p
          className="font-script text-[#9b0d0d]/70 leading-[1.05]"
          style={{ fontSize: 'clamp(2.8rem, 6.8vw, 5.2rem)' }}
        >
          From me to you.
        </p>
      </div>

      {/* Left GPU canvas half with inner bleed so center flowers stay whole & unclipped */}
      <canvas
        ref={leftRef}
        className={`absolute top-0 pointer-events-none will-change-transform ${
          splitting ? 'anim-curtain-split-l' : ''
        }`}
        style={{ transform: 'translate3d(0,0,0)', backfaceVisibility: 'hidden' }}
      />

      {/* Right GPU canvas half with inner bleed */}
      <canvas
        ref={rightRef}
        className={`absolute top-0 z-10 pointer-events-none will-change-transform ${
          splitting ? 'anim-curtain-split-r' : ''
        }`}
        style={{ transform: 'translate3d(0,0,0)', backfaceVisibility: 'hidden' }}
      />

      {/* Opening sparkle hint before curtains part */}
      {!splitting &&
        sparkles.map((sp, i) => (
          <span
            key={i}
            className="absolute bottom-6 anim-rose-sparkle pointer-events-none will-change-transform z-20"
            style={{
              left: sp.l,
              fontSize: sp.s,
              color: sp.c,
              ['--delay' as string]: sp.d,
              ['--sx' as string]: sp.dx,
              ['--sy' as string]: sp.dy,
            }}
          >
            {i % 2 === 0 ? '✦' : '♥'}
          </span>
        ))}
    </div>
  );
}
