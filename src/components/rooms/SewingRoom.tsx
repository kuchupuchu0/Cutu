import { useEffect, useRef, useState } from 'react';
import { ASSETS, getRelationCopy } from '../../constants/giftOptions';
import type { GiftDraft } from '../../types/gift';
import { soundEngine } from '../../utils/audio';

// 5 watercolor roses arcing smoothly around the upper rim of the wooden embroidery hoop
const RIM_FLOWERS = [
  { src: ASSETS.bloomPeony, cls: 'w-16 sm:w-18 top-[10%] -left-[3%]', rot: '-26deg', delay: '0.0s' },
  { src: ASSETS.bloomRose, cls: 'w-18 sm:w-20 -top-[2%] left-[12%]', rot: '-12deg', delay: '0.1s' },
  { src: ASSETS.bloomPeony, cls: 'w-13 sm:w-15 -top-[6%] left-[31%]', rot: '8deg', delay: '0.18s' },
  { src: ASSETS.bloomCosmos, cls: 'w-16 sm:w-18 -top-[3%] right-[12%]', rot: '16deg', delay: '0.26s' },
  { src: ASSETS.bloomPeony, cls: 'w-12 sm:w-14 top-[9%] -right-[1%]', rot: '28deg', delay: '0.34s' },
] as const;

interface StitchNode {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  isJump: boolean;
  isOuter: boolean;
}

const LOGICAL_SIZE = 320;
const HALF = LOGICAL_SIZE / 2;

/**
 * Extracts real crimson/dark embroidery thread pixels from the loaded illustration
 * and orders them into an artisan nearest-neighbor stitching walk:
 * - First stitches the center figure motif smoothly bottom-to-top / contour-by-contour
 * - Then traces around the outer ornamental thread border!
 */
function buildStitchPath(img: HTMLImageElement): StitchNode[] {
  const off = document.createElement('canvas');
  off.width = LOGICAL_SIZE;
  off.height = LOGICAL_SIZE;
  const octx = off.getContext('2d', { willReadFrequently: true });
  if (!octx) return [];

  // Match the same gentle zoom framing (`scale-[1.09]`) used by the final crisp image
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
  const drawSize = LOGICAL_SIZE * 1.09;
  const offset = (LOGICAL_SIZE - drawSize) * 0.5;
  octx.drawImage(img, offset, offset, drawSize, drawSize);

  const data = octx.getImageData(0, 0, LOGICAL_SIZE, LOGICAL_SIZE).data;
  const cell = 5;
  const innerRaw: Array<{ x: number; y: number; r: number; g: number; b: number }> = [];
  const outerRaw: Array<{ x: number; y: number; r: number; g: number; b: number }> = [];

  for (let y = 12; y < LOGICAL_SIZE - 12; y += cell) {
    for (let x = 12; x < LOGICAL_SIZE - 12; x += cell) {
      const dx = x - HALF;
      const dy = y - HALF;
      const dist = Math.hypot(dx, dy);
      if (dist > HALF - 12) continue;
      const idx = (y * LOGICAL_SIZE + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = r * 0.299 + g * 0.587 + b * 0.114;
      const saturation = Math.max(r, g, b) - Math.min(r, g, b);
      // Capture authentic dark/crimson thread strokes while skipping cream linen backdrop
      if (lum < 192 || (r > g + 34 && saturation > 38 && lum < 228)) {
        // Clamp thread pigment slightly deeper crimson so stitched line looks lush & tactile
        const tr = Math.min(182, Math.max(96, Math.round(r * 0.92 + 12)));
        const tg = Math.min(58, Math.max(14, Math.round(g * 0.68)));
        const tb = Math.min(82, Math.max(24, Math.round(b * 0.72)));
        if (dist < 104) {
          innerRaw.push({ x, y, r: tr, g: tg, b: tb });
        } else {
          outerRaw.push({ x, y, r: tr, g: tg, b: tb });
        }
      }
    }
  }

  // Greedy nearest-neighbor contour walk so needle truly follows connected artwork lines!
  const walkGroup = (
    pts: Array<{ x: number; y: number; r: number; g: number; b: number }>,
    isOuter: boolean,
    startPick: 'bottom' | 'top',
  ): StitchNode[] => {
    if (pts.length === 0) return [];
    const used = new Uint8Array(pts.length);
    let curr = 0;
    for (let i = 1; i < pts.length; i++) {
      if (startPick === 'bottom' ? pts[i].y > pts[curr].y : pts[i].y < pts[curr].y) {
        curr = i;
      }
    }
    const result: StitchNode[] = [];
    for (let step = 0; step < pts.length; step++) {
      used[curr] = 1;
      const p = pts[curr];
      const prev = result[result.length - 1];
      const dPrev = prev ? Math.hypot(p.x - prev.x, p.y - prev.y) : 0;
      result.push({
        x: p.x,
        y: p.y,
        r: p.r,
        g: p.g,
        b: p.b,
        isJump: !prev || dPrev > 15,
        isOuter,
      });

      let best = -1;
      let bestDist = Infinity;
      // Search for closest unvisited stitch pixel
      for (let j = 0; j < pts.length; j++) {
        if (used[j]) continue;
        const d = Math.hypot(pts[j].x - p.x, pts[j].y - p.y);
        // For outer ornate border, add tiny clockwise bias so it stitches around like a real hoop!
        const angBias =
          isOuter && d < 32
            ? Math.abs(
                Math.atan2(pts[j].y - HALF, pts[j].x - HALF) -
                  Math.atan2(p.y - HALF, p.x - HALF),
              ) * 4
            : 0;
        if (d + angBias < bestDist) {
          bestDist = d + angBias;
          best = j;
        }
      }
      if (best === -1) break;
      curr = best;
    }
    return result;
  };

  return [
    ...walkGroup(innerRaw, false, 'bottom'),
    ...walkGroup(outerRaw, true, 'top'),
  ];
}

// Fallback organic heart-spiral path if image fails or while decoding
function buildFallbackPath(): StitchNode[] {
  const out: StitchNode[] = [];
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * Math.PI * 2;
    const x = HALF + 16 * Math.pow(Math.sin(a), 3) * 4.5;
    const y = HALF - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 4.2;
    out.push({ x, y, r: 168, g: 28, b: 60, isJump: i === 0, isOuter: false });
  }
  return out;
}

export function SewingRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const herInitial = (draft.herName.trim()[0] || 'A').toUpperCase();
  const yourInitial = (draft.yourName.trim()[0] || 'R').toUpperCase();
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);

  const stitchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const nodesRef = useRef<StitchNode[]>([]);

  const [sewingDone, setSewingDone] = useState(false);
  const [needleState, setNeedleState] = useState({
    x: 160,
    y: 225,
    angle: -34,
    plunge: 0,
    visible: true,
    taut: 0.5,
  });
  const [runKey, setRunKey] = useState(0);
  const [imgLoadedKey, setImgLoadedKey] = useState(0);

  // Load relation-specific embroidery image & extract exact real stitch coordinates
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      try {
        const extracted = buildStitchPath(img);
        nodesRef.current = extracted.length > 25 ? extracted : buildFallbackPath();
      } catch {
        nodesRef.current = buildFallbackPath();
      }
      setImgLoadedKey((k) => k + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      nodesRef.current = buildFallbackPath();
      setImgLoadedKey((k) => k + 1);
    };
    img.src = relationCopy.sewingImage;
    return () => {
      cancelled = true;
    };
  }, [relationCopy.sewingImage]);

  // Real-time canvas embroidery engine: paints individual raised crimson satin stitches + linen pierce dimples + specular highlight!
  useEffect(() => {
    const canvas = stitchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nodes = nodesRef.current.length > 0 ? nodesRef.current : buildFallbackPath();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    setSewingDone(false);

    // Draw subtle tailor's chalk transfer sketch faintly beneath so artisan needle follows real pattern
    const sourceImg = imgRef.current;
    const revealMaskCanvas = document.createElement('canvas');
    revealMaskCanvas.width = LOGICAL_SIZE;
    revealMaskCanvas.height = LOGICAL_SIZE;
    const mctx = revealMaskCanvas.getContext('2d');

    const paintedLayer = document.createElement('canvas');
    paintedLayer.width = LOGICAL_SIZE;
    paintedLayer.height = LOGICAL_SIZE;
    const pctx = paintedLayer.getContext('2d');

    const blendTemp = document.createElement('canvas');
    blendTemp.width = LOGICAL_SIZE;
    blendTemp.height = LOGICAL_SIZE;
    const bctx = blendTemp.getContext('2d');

    const durationMs = 6200;
    const start = performance.now();
    let drawnCount = 0;
    let rafId = 0;
    let lastTick = 0;
    let lastUiUpdate = 0;

    // Helper: draw one tactile raised cotton embroidery backstitch onto the linen!
    const paintStitch = (prev: StitchNode | undefined, curr: StitchNode) => {
      if (!pctx) return;

      // Tiny recessed fabric needle pierce dimple
      pctx.fillStyle = 'rgba(72, 34, 24, 0.28)';
      pctx.beginPath();
      pctx.arc(curr.x, curr.y, 1.35, 0, Math.PI * 2);
      pctx.fill();

      if (prev && !curr.isJump) {
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const segLen = Math.hypot(dx, dy);
        if (segLen > 0.6) {
          // 1) Soft cast shadow underneath raised cotton thread
          pctx.strokeStyle = 'rgba(66, 20, 30, 0.28)';
          pctx.lineWidth = curr.isOuter ? 3.2 : 3.4;
          pctx.lineCap = 'round';
          pctx.beginPath();
          pctx.moveTo(prev.x + 0.7, prev.y + 1.2);
          pctx.lineTo(curr.x + 0.7, curr.y + 1.2);
          pctx.stroke();

          // 2) Rich twisted crimson embroidery floss body
          pctx.strokeStyle = `rgb(${curr.r}, ${curr.g}, ${curr.b})`;
          pctx.lineWidth = curr.isOuter ? 2.5 : 2.7;
          pctx.lineCap = 'round';
          pctx.beginPath();
          pctx.moveTo(prev.x, prev.y);
          pctx.lineTo(curr.x, curr.y);
          pctx.stroke();

          // 3) Subtle silky top sheen highlight catching warm room light
          pctx.strokeStyle = `rgba(255, 198, 208, 0.42)`;
          pctx.lineWidth = 0.85;
          pctx.beginPath();
          pctx.moveTo(prev.x - 0.35, prev.y - 0.45);
          pctx.lineTo(curr.x - 0.35, curr.y - 0.45);
          pctx.stroke();
        }
      } else {
        // Seed knot stitch when starting a fresh contour jump
        pctx.fillStyle = `rgb(${curr.r}, ${curr.g}, ${curr.b})`;
        pctx.beginPath();
        pctx.arc(curr.x, curr.y, 1.9, 0, Math.PI * 2);
        pctx.fill();
      }

      // Soft feathered mask reveal right underneath freshly stitched region
      if (mctx) {
        const g = mctx.createRadialGradient(curr.x, curr.y, 1, curr.x, curr.y, 8.5);
        g.addColorStop(0, 'rgba(0,0,0,0.92)');
        g.addColorStop(0.65, 'rgba(0,0,0,0.55)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        mctx.fillStyle = g;
        mctx.beginPath();
        mctx.arc(curr.x, curr.y, 8.5, 0, Math.PI * 2);
        mctx.fill();
      }
    };

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const rawP = Math.min(1, elapsed / durationMs);
      // Slight ease so finishing border feels intentional and smooth
      const easedP = rawP < 0.92 ? rawP / 0.92 * 0.95 : 0.95 + ((rawP - 0.92) / 0.08) * 0.05;
      const targetIdx = Math.min(nodes.length, Math.floor(easedP * nodes.length));

      while (drawnCount < targetIdx) {
        paintStitch(drawnCount > 0 ? nodes[drawnCount - 1] : undefined, nodes[drawnCount]);
        drawnCount++;
      }

      // Composite: 1) subtle chalk guide -> 2) revealed crisp illustration -> 3) tactile raised thread stitches!
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

      if (sourceImg) {
        const drawSize = LOGICAL_SIZE * 1.09;
        const offset = (LOGICAL_SIZE - drawSize) * 0.5;
        // Faint tailor's transfer guide
        ctx.save();
        ctx.globalAlpha = 0.085;
        ctx.drawImage(sourceImg, offset, offset, drawSize, drawSize);
        ctx.restore();

        // Real stitched illustration pixels revealed ONLY directly along stitched regions!
        if (mctx && bctx && drawnCount > 0) {
          ctx.save();
          bctx.globalCompositeOperation = 'source-over';
          bctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
          bctx.drawImage(sourceImg, offset, offset, drawSize, drawSize);
          bctx.globalCompositeOperation = 'destination-in';
          bctx.drawImage(revealMaskCanvas, 0, 0);
          ctx.globalAlpha = 0.88 * Math.min(1, rawP * 1.15);
          ctx.drawImage(blendTemp, 0, 0);
          ctx.restore();
        }
      }

      // Tactile raised stitched floss layer on top!
      ctx.save();
      ctx.globalAlpha = rawP > 0.94 ? Math.max(0.28, 1 - (rawP - 0.94) / 0.06 * 0.72) : 0.96;
      ctx.drawImage(paintedLayer, 0, 0);
      ctx.restore();

      // Rhythmic audio needle tick
      if (elapsed - lastTick > 155 && rawP < 0.99) {
        lastTick = elapsed;
        soundEngine.playStitch();
      }

      // Update live silver sewing needle position & plunging stitch cycle
      if (now - lastUiUpdate > 24 || rawP >= 1) {
        lastUiUpdate = now;
        const activeNode = nodes[Math.max(0, Math.min(nodes.length - 1, drawnCount - 1))];
        const prevNode = nodes[Math.max(0, Math.min(nodes.length - 1, drawnCount - 3))];
        const moveAng = Math.atan2(activeNode.y - prevNode.y, activeNode.x - prevNode.x);
        const stitchWave = Math.sin(elapsed * 0.022);
        const plunge = Math.max(0, stitchWave); // 0 = pulled up, 1 = pierced into linen
        const tiltDeg = -32 + Math.cos(moveAng) * 14 + plunge * 8;
        setNeedleState({
          x: activeNode.x,
          y: activeNode.y,
          angle: tiltDeg,
          plunge,
          visible: rawP < 1,
          taut: 0.5 + 0.5 * stitchWave,
        });
      }

      if (rawP < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setSewingDone(true);
        soundEngine.playBloom();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [runKey, imgLoadedKey]);

  const replay = () => {
    soundEngine.playPop();
    setRunKey((k) => k + 1);
  };

  // Compute live needle eye position in SVG viewBox space (320x320) so red thread stays locked inside the eye!
  const eyeRad = (needleState.angle * Math.PI) / 180;
  const shaftOffsetY = -44 + needleState.plunge * 8;
  const bobY = needleState.plunge * 4.5;
  const eyeX = needleState.x + (-Math.sin(eyeRad)) * (shaftOffsetY + 8);
  const eyeY = needleState.y + bobY + (Math.cos(eyeRad)) * (shaftOffsetY + 8);
  // Dynamic natural gravity slack catenary thread reaching the leaning wooden thread spool at (294, 294)
  const spoolX = 294;
  const spoolY = 286;
  const midX = (eyeX + spoolX) * 0.52 + (1 - needleState.taut) * 18;
  const midY = (eyeY + spoolY) * 0.5 + 26 + (1 - needleState.taut) * 38;

  return (
    <div className="min-h-[100dvh] w-full bg-watercolor-paper px-4 sm:px-6 pt-15 pb-5 sm:pt-18 sm:pb-8 flex flex-col items-center justify-center relative overflow-hidden">
      <div className="text-center max-w-lg mb-7 sm:mb-10 anim-fade-up">
        <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-1">
          Room 2 · The sewing room
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-[38px] text-[#2c131d] leading-tight">
          Sewn in <span className="hl-butter">one thread.</span>
        </h2>
      </div>

      {/* Wooden Embroidery Hoop Stage */}
      <button
        type="button"
        onClick={replay}
        aria-label="Tap embroidery hoop to watch it sew again"
        className="relative w-[min(78vw,300px)] h-[min(78vw,300px)] sm:w-[340px] sm:h-[340px] lg:w-[396px] lg:h-[396px] max-h-[46dvh] max-w-[46dvh] lg:max-h-none lg:max-w-none flex items-center justify-center cursor-pointer group focus:outline-none select-none shrink-0"
      >
        {/* Brass Tension Screw Clasp at Top */}
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 flex flex-col items-center z-0"
          aria-hidden="true"
        >
          <span className="w-11 h-2 rounded-full bg-gradient-to-b from-[#e0ca96] to-[#91723a] shadow-sm" />
          <span className="w-5 h-5 rounded-sm bg-gradient-to-r from-[#b4864f] via-[#e4c68e] to-[#9c6f3e] -mt-0.5 shadow" />
        </div>

        {/* Soft Cast Shadow beneath Hoop */}
        <div
          className="absolute inset-0 rounded-full shadow-[12px_22px_40px_rgba(92,48,30,0.24)]"
          aria-hidden="true"
        />

        {/* Outer Wooden Hoop Rim */}
        <div
          className="relative w-full h-full rounded-full p-[14px] sm:p-[16px]"
          style={{
            background:
              'conic-gradient(from 135deg, #dfba86, #ba844e, #e6c496, #ad7540, #d4a36e, #dfba86)',
          }}
        >
          {/* Inner Wooden Bevel Shadow + Woven Linen Fabric */}
          <div className="w-full h-full rounded-full p-[3px] bg-[#916032] shadow-[inset_0_5px_14px_rgba(0,0,0,0.36)] overflow-hidden relative bg-[#f6ecda]">
            {/* Realistic fine cross-hatch woven linen fabric grain */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                backgroundColor: '#f6ecda',
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(162,130,92,0.08) 0px, rgba(162,130,92,0.08) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(162,130,92,0.08) 0px, rgba(162,130,92,0.08) 1px, transparent 1px, transparent 4px)',
              }}
            />

            {/* Crisp final embroidery image fades in seamlessly only right as stitching completes */}
            <img
              src={relationCopy.sewingImage}
              alt={`${relationCopy.sewingAlt} for ${herInitial} and ${yourInitial}`}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover rounded-full scale-[1.09] mix-blend-multiply pointer-events-none transition-opacity duration-700 ${
                sewingDone ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Live Real-Stitch Embroidery Engine Canvas (individual raised satin stitches + pierce holes + linen sheen!) */}
            <canvas
              ref={stitchCanvasRef}
              className={`absolute inset-0 w-full h-full rounded-full mix-blend-multiply pointer-events-none transition-opacity duration-500 ${
                sewingDone ? 'opacity-0' : 'opacity-100'
              }`}
              aria-hidden="true"
            />

            {/* Subtle warm inner-rim linen shadow depth */}
            <div
              className="absolute inset-0 rounded-full pointer-events-none shadow-[inset_0_4px_16px_rgba(92,56,28,0.22)]"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Live Plunging Silver Sewing Needle + Dynamic Catenary Crimson Cotton Thread Leading to Spool */}
        {needleState.visible && (
          <svg
            viewBox={`0 0 ${LOGICAL_SIZE} ${LOGICAL_SIZE}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
            aria-hidden="true"
          >
            {/* Soft linen thread shadow under hanging floss */}
            <path
              d={`M ${eyeX} ${eyeY + 3} Q ${midX + 3} ${midY + 6}, ${spoolX} ${spoolY + 4}`}
              fill="none"
              stroke="rgba(70, 22, 32, 0.18)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Dynamic slack/taut crimson cotton embroidery thread looped directly through the needle eye */}
            <path
              d={`M ${eyeX} ${eyeY} Q ${midX} ${midY}, ${spoolX} ${spoolY}`}
              fill="none"
              stroke="#b41c40"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            {/* Bright silk thread twist highlight */}
            <path
              d={`M ${eyeX} ${eyeY} Q ${midX} ${midY}, ${spoolX} ${spoolY}`}
              fill="none"
              stroke="#f28ca4"
              strokeWidth="0.65"
              strokeLinecap="round"
              strokeDasharray="4 5"
              opacity="0.72"
            />

            {/* Subtle linen piercing shadow beneath needle tip */}
            <ellipse
              cx={needleState.x + 2}
              cy={needleState.y + 2}
              rx={2.8 + (1 - needleState.plunge) * 1.4}
              ry={1.5 + (1 - needleState.plunge) * 0.8}
              fill="rgba(54, 24, 18, 0.28)"
            />

            {/* Tapered polished steel hand-sewing needle bobbing in & out of linen */}
            <g transform={`translate(${needleState.x}, ${needleState.y + needleState.plunge * 4.5}) rotate(${needleState.angle})`}>
              {/* Soft cast shadow along needle shaft */}
              <line
                x1="2.2"
                y1="-1"
                x2="2.2"
                y2={shaftOffsetY + 2}
                stroke="rgba(48, 28, 24, 0.22)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Steel shaft tapering to sharp piercing tip */}
              <polygon
                points={`0,0 -2.1,${shaftOffsetY + 12} -1.4,${shaftOffsetY} 1.4,${shaftOffsetY} 2.1,${shaftOffsetY + 12}`}
                fill="#b8c0cb"
              />
              {/* Mirror chrome highlight along steel spine */}
              <line
                x1="-0.5"
                y1="-4"
                x2="-0.5"
                y2={shaftOffsetY + 2}
                stroke="#ffffff"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.94"
              />
              {/* Slotted gold/dark needle eye carrying crimson thread */}
              <ellipse cx="0" cy={shaftOffsetY + 8} rx="0.95" ry="3.2" fill="#4f222d" />
              <circle cx="0" cy={shaftOffsetY + 7.5} r="1.3" fill="#c82348" />
              {/* Subtle specular glint pulsing when stitch pulls tight */}
              <circle
                cx="-0.8"
                cy={shaftOffsetY + 4}
                r={1.6 + needleState.taut * 1.1}
                fill="#fff6e0"
                opacity={0.45 + needleState.taut * 0.45}
              />
            </g>
          </svg>
        )}

        {/* Leaning Crimson Thread Spool at Bottom-Right */}
        <div
          className="absolute -bottom-3 right-0 sm:-right-2 w-16 h-20 rotate-[18deg] z-30 pointer-events-none drop-shadow-[8px_14px_18px_rgba(88,28,36,0.28)]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 64 80" className="w-full h-full">
            <ellipse cx="32" cy="68" rx="22" ry="7" fill="#a86d42" />
            <ellipse cx="32" cy="65" rx="22" ry="7" fill="#d9a574" />
            <rect x="14" y="18" width="36" height="47" rx="3" fill="#b42042" />
            {[22, 27, 32, 37, 42, 47, 52, 57, 61].map((y, i) => (
              <line
                key={i}
                x1="14"
                y1={y}
                x2="50"
                y2={y + 1.5}
                stroke={i % 2 === 0 ? '#dc4f6a' : '#8e1834'}
                strokeWidth="2.2"
              />
            ))}
            <ellipse cx="32" cy="18" rx="22" ry="7" fill="#b87c4b" />
            <ellipse cx="32" cy="15" rx="22" ry="7" fill="#e8bf8e" />
            <ellipse cx="32" cy="15" rx="7" ry="2.5" fill="#7a4c28" />
          </svg>
        </div>

        {/* 5 Watercolor Roses Arcing Cleanly around Top Rim Once Finished */}
        {sewingDone && (
          <>
            {RIM_FLOWERS.map((fl, i) => (
              <img
                key={i}
                src={fl.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className={`absolute mask-clean-white pointer-events-none z-30 anim-flower-pop ${fl.cls}`}
                style={{
                  ['--delay' as string]: fl.delay,
                  ['--fr0' as string]: '-22deg',
                  ['--fr1' as string]: '6deg',
                  ['--fr2' as string]: fl.rot,
                }}
              />
            ))}

            {/* Tilted Cream Keepsake Tag tailored to relation */}
            <div className="absolute -bottom-5 left-2 sm:left-0 -rotate-[3.5deg] bg-[#fffdf7] border border-[#e9d7c6] rounded-md px-6 sm:px-7 py-2 shadow-[6px_12px_22px_rgba(92,48,30,0.16)] z-30 anim-fade-up whitespace-nowrap text-center">
              <p className="font-hand font-bold text-sm text-[#4a2630] tracking-wide">
                {herInitial} &amp; {yourInitial}
              </p>
              <p className="font-hand text-[10px] font-semibold tracking-[0.06em] text-[#9b7468]">
                {relationCopy.sewingTag}
              </p>
            </div>
          </>
        )}
      </button>

      <p className="mt-7 sm:mt-9 text-xs font-semibold text-[#8c6454]">
        Watch it sew; tap to sew again
      </p>

      <button
        type="button"
        onClick={() => {
          soundEngine.playChime();
          onNext();
        }}
        className={`mt-3.5 sm:mt-4 px-9 sm:px-10 py-2.5 sm:py-3 rounded-full text-sm font-bold text-white cursor-pointer transition-transform duration-300 shadow-[0_10px_24px_rgba(232,92,140,0.3)] hover:scale-105 active:scale-95 ${
          sewingDone
            ? 'bg-gradient-to-b from-[#f47ba8] to-[#e45388] opacity-100'
            : 'bg-gradient-to-b from-[#f7a8c5] to-[#f08bb0] opacity-85'
        }`}
      >
        Next room →
      </button>
    </div>
  );
}
