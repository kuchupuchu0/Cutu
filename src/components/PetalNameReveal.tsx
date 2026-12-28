import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { getTailoredOccasionMeta, getVibeTheme } from '../constants/giftOptions';
import type { GiftDraft } from '../types/gift';
import { soundEngine } from '../utils/audio';
import { getPetalAtlas } from '../utils/petalAtlas';

interface PetalNameRevealProps {
  draft: GiftDraft;
  isEmbedded?: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onBack: () => void;
  onOpenGift: () => void;
}

interface PetalParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  spriteIdx: number;
  alpha: number;
  delay: number;
  ambient?: boolean;
}

export function PetalNameReveal({
  draft,
  isEmbedded = false,
  soundOn,
  onToggleSound,
  onBack,
  onOpenGift,
}: PetalNameRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dispersingRef = useRef(false);
  const [textReady, setTextReady] = useState(false);
  const [exiting, setExiting] = useState(false);

  const theme = getVibeTheme(draft.vibe);
  const occasion = getTailoredOccasionMeta(draft.occasion, draft.relation);
  const herName = draft.herName.trim() || 'You';
  const yourName = draft.yourName.trim() || 'Rohan';

  useEffect(() => {
    const t = window.setTimeout(() => setTextReady(true), 1250);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: PetalParticle[] = [];
    let pointerX = -9999;
    let pointerY = -9999;
    let elapsed = 0;
    let exitElapsed = 0;
    let lastTime = performance.now();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const buildParticles = () => {
      const isCoarseOrCompact =
        window.innerWidth < 900 ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
      const dpr = Math.min(window.devicePixelRatio || 1, isCoarseOrCompact ? 1.2 : 1.6);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const octx = off.getContext('2d');
      if (!octx) return;

      const maxFontSize = Math.min(width / Math.max(herName.length * 0.58, 3.2), height * 0.28, 224);
      const fontSize = Math.max(70, Math.round(maxFontSize));
      const centerY = Math.round(height * 0.39);

      octx.clearRect(0, 0, width, height);
      octx.fillStyle = '#fff';
      octx.font = `800 ${fontSize}px "Nunito", "Sour Gummy", sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(herName, width / 2, centerY);

      const imgData = octx.getImageData(0, 0, width, height).data;
      const gap = width < 640 ? 5 : 5;
      const targets: { x: number; y: number }[] = [];

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const alpha = imgData[(y * width + x) * 4 + 3];
          if (alpha > 140) {
            targets.push({ x, y });
          }
        }
      }

      const atlas = getPetalAtlas().lightSprites;
      const maxPetals = isCoarseOrCompact ? 980 : 1550;
      const step = Math.max(1, Math.ceil(targets.length / maxPetals));

      particles = [];
      for (let i = 0; i < targets.length; i += step) {
        const tgt = targets[i];
        const startX = prefersReduced ? tgt.x : tgt.x + (Math.random() - 0.5) * width * 0.55;
        const startY = prefersReduced ? tgt.y : -30 - Math.random() * height * 0.35;

        particles.push({
          x: startX,
          y: startY,
          tx: tgt.x + (Math.random() - 0.5) * 1.4,
          ty: tgt.y + (Math.random() - 0.5) * 1.4,
          vx: 0,
          vy: 0,
          size: (width < 640 ? 9.8 : 12.2) + Math.random() * 6.0,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.035,
          spriteIdx: Math.floor(((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * atlas.length),
          alpha: 0.92 + Math.random() * 0.08,
          delay: prefersReduced ? 0 : Math.random() * 0.42,
        });
      }

      // Delicate handful of stray petals drifting softly right around the letters
      const nameSpanW = Math.min(width * 0.72, herName.length * fontSize * 0.62);
      for (let i = 0; i < 12; i++) {
        const px = width / 2 + (Math.random() - 0.5) * nameSpanW;
        const py = centerY - fontSize * 0.72 + Math.random() * fontSize * 1.05;
        particles.push({
          x: px,
          y: py,
          tx: px,
          ty: py,
          vx: (Math.random() - 0.5) * 10,
          vy: -6 - Math.random() * 8,
          size: 10.5 + Math.random() * 5.8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.025,
          spriteIdx: (i * 5) % atlas.length,
          alpha: 0.65 + Math.random() * 0.25,
          delay: 0,
          ambient: true,
        });
      }
    };

    const atlasSprites = getPetalAtlas().lightSprites;
    const drawPetal = (p: PetalParticle) => {
      const sprite = atlasSprites[p.spriteIdx % atlasSprites.length];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      if (dispersingRef.current) {
        exitElapsed += dt;
      }

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (dispersingRef.current) {
          const cx = width / 2;
          const cy = height * 0.4;
          const dx = p.x - cx;
          const dy = p.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          // Swirling outward burst
          p.vx += (dx / dist) * 14 + (-dy / dist) * 4.5;
          p.vy += (dy / dist) * 14 + (dx / dist) * 4.5 - 3;
          p.x += p.vx * dt * 2.8;
          p.y += p.vy * dt * 2.8;
          p.rot += p.vrot * 4.2;
          p.alpha = Math.max(0, p.alpha - dt * 1.15);
          if (p.alpha > 0.02) drawPetal(p);
          continue;
        }

        if (p.ambient) {
          p.x = p.tx + Math.sin(elapsed * 0.8 + p.rot) * 14;
          p.y = p.ty + Math.cos(elapsed * 0.65 + p.spriteIdx) * 12;
          p.rot += p.vrot * 0.55;
          drawPetal(p);
          continue;
        }

        if (elapsed > p.delay) {
          const settleT = Math.min(1, (elapsed - p.delay) / 0.85);
          const pull = 1 - Math.exp(-(6.8 + settleT * 5.2) * dt);

          const mdx = p.x - pointerX;
          const mdy = p.y - pointerY;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 138 && mdist > 0.1) {
            const push = (1 - mdist / 138) * 510 * dt;
            p.vx += (mdx / mdist) * push;
            p.vy += (mdy / mdist) * push;
          }

          const damp = Math.exp(-7.5 * dt);
          p.vx *= damp;
          p.vy *= damp;
          p.x += (p.tx - p.x) * pull + p.vx * dt * 6;
          p.y += (p.ty - p.y) * pull + p.vy * dt * 6;
          p.rot += p.vrot * (1 - settleT * 0.72);
        } else {
          // Graceful initial descent
          p.y += 95 * dt;
          p.x += Math.sin(elapsed * 2 + p.rot) * 14 * dt;
          p.rot += p.vrot;
        }
        drawPetal(p);
      }

      if (exitElapsed < 0.95) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startAfterFonts = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Ignore font ready issues
      }
      buildParticles();
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    startAfterFonts();

    const onResize = () => buildParticles();
    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        pointerX = touch.clientX;
        pointerY = touch.clientY;
      }
    };
    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [herName, theme.petalColors]);

  const handleOpen = () => {
    if (exiting) return;
    setExiting(true);
    dispersingRef.current = true;
    soundEngine.playChime();
    if (soundOn) soundEngine.startAmbient(true);
    window.setTimeout(() => {
      onOpenGift();
    }, 680);
  };

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between text-center select-none transition-opacity duration-500"
      style={{
        background: `radial-gradient(ellipse 58% 42% at 50% 41%, ${theme.stageFrom} 0%, ${theme.stageMid} 46%, ${theme.stageTo} 100%)`,
        opacity: exiting ? 0.9 : 1,
      }}
    >
      {/* Full-viewport interactive petal canvas */}
      <canvas
        ref={canvasRef}
        data-testid="petal-name-canvas"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Top floating chrome */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-7 py-5">
        {!isEmbedded ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#2b1021] text-xs font-bold shadow-md hover:scale-105 transition-transform cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        ) : (
          <div className="w-10" aria-hidden="true" />
        )}

        {!isEmbedded ? (
          <span className="px-3.5 py-1.5 rounded-full bg-black/30 text-white/90 text-[10px] font-bold tracking-[0.18em] uppercase border border-white/10">
            Preview
          </span>
        ) : (
          <div aria-hidden="true" />
        )}

        <button
          type="button"
          aria-label="Toggle sound"
          onClick={onToggleSound}
          className="w-10 h-10 rounded-full bg-white text-[#2b1021] shadow-md flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
        </button>
      </header>

      {/* Center spacer so copy sits right underneath petal name */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-end pb-14 sm:pb-20 px-6 pointer-events-none">
        <div
          className={`space-y-4 transition-all duration-700 pointer-events-auto ${
            textReady && !exiting ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <h1
            className="font-display font-bold text-white leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.35)]"
            style={{ fontSize: 'clamp(2rem, 4.8vw, 3.6rem)' }}
          >
            {occasion.revealHeadline}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-md mx-auto leading-relaxed text-balance">
            {yourName} made you something.{' '}
            {draft.firstLine.trim() ? draft.firstLine.trim() : 'From me to you.'}
          </p>

          <div className="pt-3 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleOpen}
              className="anim-glow px-9 py-4 rounded-full text-white font-bold text-base cursor-pointer transition-transform hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(180deg, #ff789e 0%, #e84c7c 100%)',
              }}
            >
              Open your gift
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
