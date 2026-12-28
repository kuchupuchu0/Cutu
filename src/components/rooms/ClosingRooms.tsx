import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, FileDown, Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  ASSETS,
  STICKERS,
  getRelationCopy,
  getRelationMeta,
  getTailoredOccasionMeta,
  getVibeTheme,
} from '../../constants/giftOptions';
import type { GiftDraft } from '../../types/gift';
import { calculateDaysTogether, formatDuration } from '../../utils/gift';
import { soundEngine } from '../../utils/audio';
import { computeBouquetPose, rubberClamp, stepSpring } from '../../utils/motionMath';
import { downloadStandaloneHtml } from '../../utils/exportHtml';
import { getPetalAtlas } from '../../utils/petalAtlas';
import { SealIcon } from '../Icons';

interface NoteShowerParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  spriteIdx: number;
  isConfetti: boolean;
  color: string;
  age: number;
  life: number;
  swayPhase: number;
  swayAmp: number;
}

/* ---------------- ROOM 6: THE POST ROOM (EXACT VIDEO 03:19-03:25 — PASTEL POSTCARD + 2×3 SIDE-SWINGING ENVELOPES + LUSH FLOWER SHOWER!) ---------------- */
export function PostRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const cleanedReasons = draft.reasons.map((r) => r.trim()).filter(Boolean);
  const reasons =
    cleanedReasons.length > 0 ? cleanedReasons : relationCopy.reasonsDefaults;
  const [opened, setOpened] = useState<number[]>([]);
  const [poppingIdx, setPoppingIdx] = useState<number | null>(null);
  const allOpen = opened.length === reasons.length;

  // Full-viewport canvas overlay so flower petals burst out of any opened envelope without clipping!
  const showerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const showerParticlesRef = useRef<NoteShowerParticle[]>([]);
  const showerRafRef = useRef<number>(0);

  const launchPetalShower = (originX: number, originY: number, sealColor: string, count = 34) => {
    const palette = [sealColor, '#f4b342', '#f2789a', '#6fb58a', '#f59ab2', '#fff0c4'];
    for (let i = 0; i < count; i++) {
      const spreadAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      const speed = 110 + Math.random() * 250;
      const isConfetti = i % 3 === 0;
      showerParticlesRef.current.push({
        x: originX + (Math.random() - 0.5) * 32,
        y: originY + (Math.random() - 0.5) * 20,
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - 75,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 5.2,
        size: isConfetti ? 6 + Math.random() * 5 : 19 + Math.random() * 19,
        spriteIdx: Math.floor(Math.random() * 12),
        isConfetti,
        color: palette[i % palette.length],
        age: 0,
        life: 2.1 + Math.random() * 1.15,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 22 + Math.random() * 34,
      });
    }

    if (showerRafRef.current) return;
    const canvas = showerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { sprites } = getPetalAtlas();
    let lastNow = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000));
      lastNow = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const nextList: NoteShowerParticle[] = [];
      for (const p of showerParticlesRef.current) {
        p.age += dt;
        if (p.age >= p.life) continue;
        // Soft buoyant gravity + lateral flutter so petals float & rain down gracefully
        p.vx *= Math.exp(-1.55 * dt);
        p.vy += (p.isConfetti ? 230 : 148) * dt;
        if (!p.isConfetti && p.vy > 138) p.vy = 138;
        p.x += (p.vx + Math.sin(p.age * 3.8 + p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const fadeOut = p.age > p.life * 0.65 ? 1 - (p.age - p.life * 0.65) / (p.life * 0.35) : 1;
        const alpha = Math.max(0, Math.min(1, fadeOut * 0.96));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.isConfetti) {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
        } else {
          const img = sprites[p.spriteIdx % sprites.length];
          ctx.drawImage(img, -p.size * 0.5, -p.size * 0.5, p.size, p.size);
        }
        ctx.restore();
        nextList.push(p);
      }
      showerParticlesRef.current = nextList;

      if (nextList.length > 0) {
        showerRafRef.current = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        showerRafRef.current = 0;
      }
    };

    showerRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (showerRafRef.current) cancelAnimationFrame(showerRafRef.current);
      showerRafRef.current = 0;
      showerParticlesRef.current = [];
    };
  }, []);

  const toggleNote = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (!opened.includes(idx)) {
      soundEngine.playPageFlip();
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.45;
      const sealColor = envTones[idx % envTones.length].seal;
      launchPetalShower(cx, cy, sealColor, 34);

      setPoppingIdx(idx);
      window.setTimeout(() => setPoppingIdx((curr) => (curr === idx ? null : curr)), 980);
      setOpened((prev) => {
        const next = [...prev, idx];
        if (next.length === reasons.length) {
          soundEngine.playCelebration();
          window.setTimeout(() => {
            launchPetalShower(window.innerWidth * 0.5, window.innerHeight * 0.36, '#d64550', 48);
          }, 260);
        }
        return next;
      });
    }
  };

  const envTones = [
    { body: '#fce4df', flap: '#f6d0c9', seal: '#d64550', ink: '#6e2830' },
    { body: '#fdf5df', flap: '#f5e6bd', seal: '#d48d2a', ink: '#6b4f1a' },
    { body: '#dff0fa', flap: '#c6e3f4', seal: '#4c88b8', ink: '#244663' },
    { body: '#eee3f7', flap: '#dccaf0', seal: '#9a5eb5', ink: '#482857' },
    { body: '#fae9d7', flap: '#f3d8bc', seal: '#cf6f3c', ink: '#64341c' },
    { body: '#e3f0dc', flap: '#cce3c0', seal: '#529457', ink: '#2a522d' },
  ];

  return (
    <div className="h-[100dvh] w-full bg-post-peach px-4 sm:px-6 pt-16 pb-5 sm:pt-18 sm:pb-6 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Tasteful delicate botanical blooms filling empty side margins without crowding the postcard */}
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-24 sm:w-36 fixed top-16 -left-4 rotate-[164deg] pointer-events-none select-none opacity-85 anim-flower-sway"
        style={{ ['--br0' as string]: '162deg', ['--br1' as string]: '167deg', ['--dur' as string]: '9s' }}
      />
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-28 sm:w-40 fixed -bottom-4 -right-3 pointer-events-none select-none opacity-88 anim-flower-sway"
        style={{ ['--br0' as string]: '-2deg', ['--br1' as string]: '3deg', ['--dur' as string]: '8.4s' }}
      />
      <img
        src={ASSETS.bloomCosmos}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="hidden md:block w-16 lg:w-20 fixed bottom-16 left-[10%] pointer-events-none select-none opacity-75 anim-flower-sway"
        style={{ ['--br0' as string]: '-6deg', ['--br1' as string]: '5deg', ['--dur' as string]: '7.6s' }}
      />
      <img
        src={ASSETS.bloomPeony}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="hidden md:block w-16 lg:w-20 fixed top-28 right-[11%] pointer-events-none select-none opacity-72 anim-flower-sway"
        style={{ ['--br0' as string]: '5deg', ['--br1' as string]: '-4deg', ['--dur' as string]: '8.8s' }}
      />

      {/* Full-screen floating watercolor flower/petal shower overlay */}
      <canvas
        ref={showerCanvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none z-40"
        aria-hidden="true"
      />

      <div className="text-center max-w-lg mb-2.5 sm:mb-3 anim-fade-up shrink-0 relative z-10">
        <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
          Room 3 · The post room
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-[34px] text-[#2c131d] leading-tight">
          Some <span className="hl-butter">post</span> for you.
        </h2>
      </div>

      {/* Polka-Dot Pink Postcard Sheet with White Header Strip (compact so all 6 envelopes fit in 100dvh!) */}
      <div
        className="w-full max-w-[348px] sm:max-w-[382px] rounded-sm p-2.5 sm:p-3 shadow-[12px_20px_44px_rgba(128,48,74,0.2)] anim-fade-scale relative z-10 shrink-0"
        style={{
          backgroundColor: '#f6a7bd',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.62) 2px, transparent 2px)',
          backgroundSize: '15px 15px',
        }}
      >
        {/* White header strip */}
        <div className="bg-[#fffdf9] rounded-xs px-4 py-1.5 sm:py-2 text-center mb-2 sm:mb-2.5 shadow-xs">
          <h3 className="font-script text-3xl sm:text-[36px] text-[#b82d52] leading-none">
            {relationCopy.postTitle}
          </h3>
          <p className="font-hand text-[11px] text-[#9c6f7e] mt-0.5">
            {draft.relation === 'bestie'
              ? reasons.length === 6
                ? 'six small notes, just for you'
                : `${reasons.length} small notes, just for you`
              : reasons.length === 6
                ? 'six small reasons, just for you'
                : `${reasons.length} small reasons, just for you`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 overflow-visible">
          {reasons.map((text, idx) => {
            const isOpen = opened.includes(idx);
            const isLeft = idx % 2 === 0;
            const tone = envTones[idx % envTones.length];
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => toggleNote(idx, e)}
                aria-label={isOpen ? text : `Open envelope note ${idx + 1}`}
                className={`relative aspect-[1.58/1] w-full p-0 border-0 bg-transparent cursor-pointer focus:outline-none perspective-1200 group ${
                  poppingIdx === idx ? 'z-30' : isOpen ? 'z-10' : 'z-20'
                }`}
              >
                {/* Crisp Cream Dashed-Border Note Card Underneath */}
                <div
                  className="absolute inset-0 rounded-xs bg-[#fffdf8] p-1.5 shadow-xs"
                >
                  <div className="w-full h-full border border-dashed border-[#eab4c4] rounded-xs flex items-center justify-center p-2 text-center">
                    <p className="font-hand font-semibold text-[11px] sm:text-xs leading-snug text-[#462531]">
                      {text}
                    </p>
                  </div>
                </div>

                {/* Opaque Side-Swinging Pastel Envelope Cover casting soft shadow (exact video 03:22!) */}
                <div
                  className={`absolute inset-0 rounded-xs overflow-hidden preserve-3d shadow-[0_6px_14px_rgba(92,48,58,0.16)] ${
                    isOpen
                      ? isLeft
                        ? 'anim-env-side-l pointer-events-none'
                        : 'anim-env-side-r pointer-events-none'
                      : 'group-hover:-translate-y-0.5 transition-transform'
                  }`}
                  style={{
                    backgroundColor: tone.body,
                    backfaceVisibility: 'visible',
                  }}
                >
                  {/* Front envelope face */}
                  <div className="absolute inset-0 backface-hidden">
                    <svg
                      viewBox="0 0 180 130"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      <polygon points="0,0 90,72 0,130" fill={tone.flap} opacity="0.72" />
                      <polygon points="180,0 90,72 180,130" fill={tone.flap} opacity="0.72" />
                      <polygon points="0,130 90,64 180,130" fill={tone.body} />
                      <polygon points="0,0 180,0 90,72" fill={tone.flap} />
                    </svg>
                    <span
                      className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 text-base drop-shadow-xs"
                      style={{ color: tone.seal }}
                      aria-hidden="true"
                    >
                      ♥
                    </span>
                  </div>
                  {/* Opaque warm cream inner flap backside visible when swung open */}
                  <div
                    className="absolute inset-0 bg-[#fff5ee] border border-[#f2d6df] shadow-[8px_12px_20px_rgba(92,48,58,0.16)] backface-hidden"
                    style={{ transform: 'rotateY(180deg)' }}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs font-semibold text-[#8a5568] shrink-0 relative z-10">
        {allOpen ? 'Every note opened!' : 'Tap on envelope to open it'}
      </p>

      <button
        type="button"
        onClick={() => {
          soundEngine.playChime();
          onNext();
        }}
        className="mt-2.5 btn-berry px-9 py-2.5 rounded-full text-sm font-bold cursor-pointer shrink-0 relative z-10"
      >
        Next room →
      </button>
    </div>
  );
}

/* ---------------- ROOM 7: THE READING ROOM (KRAFT ENVELOPE + WAX SEAL + LETTER) ---------------- */
export function LetterRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const theme = getVibeTheme(draft.vibe);
  const sticker = STICKERS.find((s) => s.id === draft.sticker) ?? STICKERS[0];
  const herName = draft.herName.trim() || 'You';
  const yourName = draft.yourName.trim() || 'Rohan';
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const fullLetter =
    draft.letter.trim() || relationCopy.letterDefault(yourName);

  const [stage, setStage] = useState<'sealed' | 'flap' | 'rising' | 'sink' | 'open'>('sealed');
  const [flapBehind, setFlapBehind] = useState(false);
  const [playingVoice, setPlayingVoice] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const typedTextRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const letterScrollRef = useRef<HTMLDivElement | null>(null);
  const typingRafRef = useRef<number>(0);

  const updateScrollHint = () => {
    const el = letterScrollRef.current;
    if (!el) {
      setShowScrollHint(false);
      return;
    }
    const overflows = el.scrollHeight > el.clientHeight + 10;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 14;
    setShowScrollHint(overflows && !atBottom);
  };

  const finishTypingNow = () => {
    if (typingRafRef.current) {
      window.cancelAnimationFrame(typingRafRef.current);
      typingRafRef.current = 0;
    }
    if (typedTextRef.current) {
      typedTextRef.current.textContent = fullLetter;
    }
    if (caretRef.current) {
      caretRef.current.style.display = 'none';
    }
    window.requestAnimationFrame(updateScrollHint);
  };

  // Silky zero-re-render typewriter: mutates textContent via rAF so mobile/tablet/desktop scrolling stays 60fps!
  // Scales speed gracefully for long letters so even a 2,500+ char letter finishes smoothly in ~6 seconds.
  useEffect(() => {
    if (stage !== 'open') return;
    const textEl = typedTextRef.current;
    const caretEl = caretRef.current;
    if (!textEl) return;
    textEl.textContent = '';
    if (caretEl) caretEl.style.display = 'inline-block';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      textEl.textContent = fullLetter;
      if (caretEl) caretEl.style.display = 'none';
      window.requestAnimationFrame(updateScrollHint);
      return;
    }

    let lastShown = 0;
    let lastHintCheck = 0;
    const start = performance.now();
    // Gentle serene pace for short notes; smooth capped ~6s pacing for long unlimited letters
    const charsPerMs = Math.max(0.088, fullLetter.length / 6000);

    const step = (now: number) => {
      const nextLen = Math.min(fullLetter.length, Math.floor((now - start) * charsPerMs));
      if (nextLen !== lastShown) {
        lastShown = nextLen;
        textEl.textContent = fullLetter.slice(0, nextLen);
        if (now - lastHintCheck > 180) {
          lastHintCheck = now;
          updateScrollHint();
        }
      }
      if (nextLen < fullLetter.length) {
        typingRafRef.current = window.requestAnimationFrame(step);
      } else {
        typingRafRef.current = 0;
        if (caretEl) caretEl.style.display = 'none';
        updateScrollHint();
      }
    };
    typingRafRef.current = window.requestAnimationFrame(step);
    const onResize = () => updateScrollHint();
    window.addEventListener('resize', onResize);
    return () => {
      if (typingRafRef.current) {
        window.cancelAnimationFrame(typingRafRef.current);
        typingRafRef.current = 0;
      }
      window.removeEventListener('resize', onResize);
    };
  }, [stage, fullLetter]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      soundEngine.setMusicDuck(false);
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleBreakSeal = () => {
    if (stage !== 'sealed') return;
    soundEngine.playWaxCrack();
    setStage('flap');
    // Drop the swinging top flap behind the pocket once past 90° so the letter truly emerges from inside!
    timersRef.current.push(window.setTimeout(() => setFlapBehind(true), 410));
    timersRef.current.push(
      window.setTimeout(() => {
        setStage('rising');
        soundEngine.playPageFlip();
      }, 640),
    );
    timersRef.current.push(window.setTimeout(() => setStage('sink'), 1660));
    timersRef.current.push(
      window.setTimeout(() => {
        setStage('open');
        soundEngine.playBloom();
      }, 2380),
    );
  };

  const stopVoiceNote = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingVoice(false);
    soundEngine.setMusicDuck(false);
  };

  const toggleVoice = () => {
    if (!draft.voiceNoteDataUrl) return;
    if (playingVoice && audioRef.current) {
      audioRef.current.pause();
      setPlayingVoice(false);
      soundEngine.setMusicDuck(false);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const audio = new Audio(draft.voiceNoteDataUrl);
    audioRef.current = audio;
    const restoreMusic = () => {
      if (audioRef.current === audio) {
        setPlayingVoice(false);
        soundEngine.setMusicDuck(false);
      }
    };
    audio.onended = restoreMusic;
    audio.onerror = restoreMusic;
    audio.onpause = () => {
      if (audioRef.current === audio) {
        setPlayingVoice(false);
        soundEngine.setMusicDuck(false);
      }
    };
    soundEngine.setMusicDuck(true);
    setPlayingVoice(true);
    audio.play().catch(restoreMusic);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-cream-room px-4 sm:px-6 pt-15 pb-5 sm:pt-18 sm:pb-8 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle botanical rose accents in opposite empty corners (hidden on narrow phones to prevent scroll/repaint jitter) */}
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="hidden sm:block w-28 sm:w-36 fixed top-14 -right-3 rotate-[172deg] -scale-x-100 pointer-events-none select-none opacity-80 anim-flower-sway"
        style={{ ['--br0' as string]: '170deg', ['--br1' as string]: '175deg', ['--dur' as string]: '9s' }}
      />
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="hidden sm:block w-28 sm:w-36 fixed -bottom-4 -left-3 -scale-x-100 pointer-events-none select-none opacity-80 anim-flower-sway"
        style={{ ['--br0' as string]: '-2deg', ['--br1' as string]: '3deg', ['--dur' as string]: '8.6s' }}
      />
      <div className="text-center max-w-lg mb-4 sm:mb-6 anim-fade-up relative z-20 shrink-0">
        <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
          Room 4 · The reading room
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-[36px] text-[#2c131d] leading-tight">
          A letter, sealed just for <em>you</em>.
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#6c4d59]">
          {stage === 'open' ? `Written by ${yourName}.` : 'Tap the wax seal to break it open.'}
        </p>
      </div>

      {stage !== 'open' ? (
        /* Authentic Kraft-Brown Folded Envelope with continuous flap swing -> golden glow -> letter pull-out -> sink transition */
        <div
          className={`relative mt-14 sm:mt-20 mb-4 w-full max-w-[330px] sm:max-w-[390px] aspect-[3/2] perspective-1200 shrink-0 ${
            stage === 'sink' ? 'anim-env-sink pointer-events-none' : ''
          }`}
        >
          {/* Warm golden luminous glow rising behind the opened envelope mouth */}
          {(stage === 'rising' || stage === 'sink') && (
            <div
              className="absolute -inset-x-10 -top-24 bottom-8 rounded-full pointer-events-none anim-env-aura z-0"
              style={{
                background: 'radial-gradient(circle at 50% 62%, rgba(255, 224, 152, 0.72) 0%, rgba(250, 178, 198, 0.28) 44%, transparent 72%)',
              }}
              aria-hidden="true"
            />
          )}

          <button
            type="button"
            onClick={handleBreakSeal}
            aria-label="Break the wax seal to open the letter"
            disabled={stage !== 'sealed'}
            className="relative w-full h-full cursor-pointer group focus:outline-none disabled:cursor-default"
          >
            {/* Grounded soft ambient surface shadow (pure radial-gradient, zero blur filter lag!) */}
            <div
              className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 w-[108%] h-14 rounded-[100%] -z-10"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(68,36,18,0.26) 0%, rgba(84,42,22,0.11) 42%, rgba(84,42,22,0) 74%)',
              }}
              aria-hidden="true"
            />
            {/* Back interior wall (z-0) with layered contact + ambient lift shadows */}
            <div className="absolute inset-0 rounded-xl bg-[#734520] shadow-[0_4px_10px_rgba(62,32,14,0.16),0_18px_36px_rgba(68,38,18,0.22),0_34px_68px_rgba(68,34,18,0.18)] z-0" />

            {/* Top Flap swings back smoothly on top center; drops behind letter once past 90°! */}
            <div
              className={`absolute inset-x-[4px] top-0 h-[58%] preserve-3d pointer-events-none ${
                flapBehind ? 'z-[2]' : 'z-[25]'
              } ${stage !== 'sealed' ? 'anim-env-flap-swing' : ''}`}
              style={{ transformOrigin: 'top center' }}
            >
              {/* Outer kraft flap triangle */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  background: 'linear-gradient(180deg, #d39f66 0%, #aa723c 100%)',
                  filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.2))',
                }}
              />
              {/* Warm cream inner kraft lining revealed when flipped open! */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  transform: 'rotateX(180deg)',
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  background: 'linear-gradient(180deg, #e0be96 0%, #bd8d59 100%)',
                }}
              />
            </div>

            {/* Folded Cream Lined Letter Sheet — physically tucked INSIDE the pocket (z-[8]) and rises out gloriously! */}
            <div
              className={`absolute left-5 right-5 top-3 bottom-3 rounded-lg bg-lined-paper border border-[#e7d0b2] shadow-[0_18px_38px_rgba(72,40,20,0.22)] px-6 py-5 flex flex-col justify-start z-[8] ${
                stage === 'rising' || stage === 'sink' ? 'anim-letter-rise' : 'translate-y-[6px]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-script text-xl text-[#9b1c3e] leading-none">
                  Dearest {herName},
                </p>
                <span className="text-xl" aria-hidden="true">{sticker.glyph}</span>
              </div>
              <div className="space-y-2.5 mt-2">
                <div className="h-1.5 rounded-full bg-[#e3c9b2]/80 w-full" />
                <div className="h-1.5 rounded-full bg-[#e3c9b2]/75 w-11/12" />
                <div className="h-1.5 rounded-full bg-[#e3c9b2]/65 w-4/5" />
                <div className="h-1.5 rounded-full bg-[#e3c9b2]/55 w-2/3" />
              </div>
            </div>

            {/* Delicate golden sparkles & mini hearts floating upward out of the envelope mouth as letter rises */}
            {(stage === 'rising' || stage === 'sink') && (
              <div className="pointer-events-none absolute inset-x-0 top-6 z-[12]" aria-hidden="true">
                {[
                  { l: '24%', bx: '-36px', by: '-128px', g: '✦', c: '#f2be54', d: '0ms', s: '16px' },
                  { l: '38%', bx: '-18px', by: '-156px', g: '♥', c: '#e87a98', d: '120ms', s: '14px' },
                  { l: '52%', bx: '6px', by: '-174px', g: '✧', c: '#f7c966', d: '80ms', s: '18px' },
                  { l: '66%', bx: '24px', by: '-148px', g: '♥', c: '#f29ab2', d: '180ms', s: '14px' },
                  { l: '78%', bx: '40px', by: '-120px', g: '✦', c: '#f2be54', d: '240ms', s: '15px' },
                ].map((sp, i) => (
                  <span
                    key={i}
                    className="absolute anim-letter-spark"
                    style={{
                      left: sp.l,
                      color: sp.c,
                      fontSize: sp.s,
                      ['--bx' as string]: sp.bx,
                      ['--by' as string]: sp.by,
                      ['--sdelay' as string]: sp.d,
                      ['--sdur' as string]: '1350ms',
                    }}
                  >
                    {sp.g}
                  </span>
                ))}
              </div>
            )}

            {/* Folded Front Pocket (left, right, and bottom kraft triangles stay IN FRONT at z-[15]!) */}
            <svg
              viewBox="0 0 300 200"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full rounded-xl overflow-hidden pointer-events-none z-[15]"
            >
              <defs>
                <linearGradient id="kraftL" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#B98147" />
                  <stop offset="100%" stopColor="#8A5628" />
                </linearGradient>
                <linearGradient id="kraftR" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#B98147" />
                  <stop offset="100%" stopColor="#8A5628" />
                </linearGradient>
                <linearGradient id="kraftB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C79055" />
                  <stop offset="100%" stopColor="#96602E" />
                </linearGradient>
              </defs>
              <polygon points="0,0 150,108 0,200" fill="url(#kraftL)" />
              <polygon points="300,0 150,108 300,200" fill="url(#kraftR)" />
              <polygon points="0,200 150,96 300,200" fill="url(#kraftB)" />
            </svg>

            {/* Wax Seal + Golden Shockwave Ring + Cracking Shards */}
            {stage === 'sealed' ? (
              <span
                className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 z-30 w-18 h-18 rounded-full text-white flex items-center justify-center shadow-[0_10px_24px_rgba(100,14,42,0.45)] ring-4 ring-[#ffffff]/35 group-hover:scale-110 transition-transform"
                style={{ background: `radial-gradient(circle at 35% 30%, #e03f72 0%, ${theme.accent} 65%, ${theme.accentDark} 100%)` }}
              >
                <SealIcon id={draft.seal} className="w-7 h-7" />
              </span>
            ) : (
              <div className="pointer-events-none absolute left-1/2 top-[56%] z-30" aria-hidden="true">
                {/* Golden expanding shockwave ring */}
                <span className="w-20 h-20 rounded-full border-2 border-[#f6c866] absolute anim-seal-ring" />
                {[
                  { sx: '-74px', sy: '-32px', sr: '-140deg', c: theme.accent },
                  { sx: '82px', sy: '-40px', sr: '165deg', c: theme.accent },
                  { sx: '-50px', sy: '60px', sr: '210deg', c: theme.accentDark },
                  { sx: '62px', sy: '52px', sr: '-185deg', c: theme.accentDark },
                  { sx: '0px', sy: '-72px', sr: '120deg', c: '#f2be54' },
                  { sx: '-34px', sy: '-62px', sr: '95deg', c: '#f7d88b' },
                  { sx: '42px', sy: '-58px', sr: '-110deg', c: '#f7d88b' },
                  { sx: '0px', sy: '70px', sr: '190deg', c: '#e87a98' },
                ].map((sh, i) => (
                  <span
                    key={i}
                    className={`absolute anim-shard ${i >= 4 ? 'w-3 h-3 rounded-full' : 'w-4 h-4 rounded-sm'}`}
                    style={{
                      backgroundColor: sh.c,
                      ['--sx' as string]: sh.sx,
                      ['--sy' as string]: sh.sy,
                      ['--sr' as string]: sh.sr,
                    }}
                  />
                ))}
              </div>
            )}

            <span className="absolute -bottom-9 left-1/2 -translate-x-1/2 text-xs font-bold tracking-wide text-[#7c5646] whitespace-nowrap">
              {stage === 'sealed' ? 'Tap wax seal to break it' : 'Opening your letter…'}
            </span>
          </button>
        </div>
      ) : (
        <div className="relative w-full max-w-[540px] anim-letter-present">
          {/* Celebratory delicate floating stars & blush hearts fanning out behind the grand revealed letter card */}
          <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
            {[
              { x: '4%', y: '14%', bx: '-48px', by: '-46px', g: '✦', c: '#eab338', d: '40ms', s: '22px' },
              { x: '96%', y: '12%', bx: '52px', by: '-52px', g: '♥', c: '#e05882', d: '100ms', s: '22px' },
              { x: '1%', y: '80%', bx: '-46px', by: '26px', g: '✧', c: '#e07a9c', d: '140ms', s: '20px' },
              { x: '98%', y: '82%', bx: '46px', by: '30px', g: '✦', c: '#eab338', d: '180ms', s: '21px' },
              { x: '22%', y: '1%', bx: '-24px', by: '-58px', g: '♥', c: '#ec7fa2', d: '110ms', s: '19px' },
              { x: '78%', y: '2%', bx: '26px', by: '-62px', g: '✦', c: '#f2bd48', d: '70ms', s: '20px' },
            ].map((sp, i) => (
              <span
                key={i}
                className="absolute anim-letter-spark drop-shadow-[0_2px_6px_rgba(234,179,56,0.35)]"
                style={{
                  left: sp.x,
                  top: sp.y,
                  color: sp.c,
                  fontSize: sp.s,
                  ['--bx' as string]: sp.bx,
                  ['--by' as string]: sp.by,
                  ['--sdelay' as string]: sp.d,
                  ['--sdur' as string]: '2100ms',
                }}
              >
                {sp.g}
              </span>
            ))}
          </div>

          {/* Warm ambient backing glow + wide tabletop lift shadow (zero runtime blur filter cost!) */}
          <div
            className="absolute -inset-10 rounded-3xl pointer-events-none -z-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 48%, rgba(248, 210, 178, 0.62) 0%, rgba(238, 172, 196, 0.28) 44%, rgba(238, 172, 196, 0) 74%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 w-[96%] h-16 rounded-[100%] -z-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(86,42,26,0.22) 0%, rgba(102,52,38,0.08) 46%, rgba(102,52,38,0) 76%)',
            }}
            aria-hidden="true"
          />

          <div className="bg-lined-paper rounded-2xl border border-[#e6cda9] shadow-[0_2px_8px_rgba(88,42,24,0.08),0_16px_32px_rgba(92,46,28,0.14),0_36px_78px_rgba(88,40,26,0.2)] px-6 sm:px-11 py-6 sm:py-9 relative overflow-hidden">
            {/* Fine double hairline antique-gold letterpress inner border */}
            <div
              className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#d8b473]/55"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-[15px] rounded-[10px] border border-[#e3c893]/40"
              aria-hidden="true"
            />
            {/* Delicate corner diamond flourishes */}
            {[
              'top-[7px] left-[7px]',
              'top-[7px] right-[7px]',
              'bottom-[7px] left-[7px]',
              'bottom-[7px] right-[7px]',
            ].map((pos, i) => (
              <span
                key={i}
                className={`pointer-events-none absolute ${pos} text-[9px] text-[#c79a4b]/80 leading-none select-none`}
                aria-hidden="true"
              >
                ◆
              </span>
            ))}

            {/* Diagonal pearlescent golden shimmer beam sweeping softly across the parchment */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-52 anim-letter-shimmer z-10 will-change-transform"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,244,196,0.58) 44%, rgba(255,255,255,0.78) 52%, rgba(255,222,232,0.3) 68%, transparent 100%)',
              }}
              aria-hidden="true"
            />

            <span className="absolute top-5 right-6 text-3xl sm:text-4xl anim-sticker-in z-20" style={{ animationDelay: '360ms' }} aria-hidden="true">
              {sticker.glyph}
            </span>
            <p className="font-script text-2xl sm:text-[34px] text-[#9b1c3e] mb-2.5 sm:mb-3.5 anim-letter-fold-open relative z-10 pr-10">
              Dearest {herName},
            </p>
            <div className="relative z-10">
              <div
                ref={letterScrollRef}
                onScroll={updateScrollHint}
                onClick={finishTypingNow}
                title="Tap to finish typing"
                className="max-h-[36dvh] sm:max-h-[40dvh] lg:max-h-[38dvh] overflow-y-auto pr-2 scroll-touch cursor-text"
              >
                <p className="font-hand text-[15px] sm:text-lg leading-[30px] sm:leading-[34px] text-[#3a2026] whitespace-pre-wrap min-h-[104px] sm:min-h-[132px] pb-3">
                  <span ref={typedTextRef} />
                  <span
                    ref={caretRef}
                    className="inline-block w-0.5 h-5 bg-[#b8194a] ml-0.5 align-middle anim-caret"
                  />
                </p>
              </div>
              {/* Soft parchment fade at bottom edge whenever more letter text sits below */}
              <div
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-9 transition-opacity duration-300 ${
                  showScrollHint ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background: 'linear-gradient(to bottom, rgba(255,248,232,0) 0%, rgba(255,248,232,0.92) 85%, #fff8e8 100%)',
                }}
                aria-hidden="true"
              />
            </div>

            {/* Cute subtle scroll-down cue shown automatically for long letters */}
            <div
              className={`mt-1.5 flex items-center justify-center relative z-10 transition-all duration-300 ${
                showScrollHint ? 'opacity-100 h-6' : 'opacity-0 h-0 overflow-hidden pointer-events-none'
              }`}
              aria-hidden={!showScrollHint}
            >
              <button
                type="button"
                onClick={() => {
                  const el = letterScrollRef.current;
                  if (el) el.scrollBy({ top: Math.max(120, el.clientHeight * 0.65), behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#fcebf0]/90 border border-[#f0cbd7] text-[11px] font-hand font-semibold text-[#a03d5a] shadow-2xs anim-gentle-bounce cursor-pointer"
              >
                <span>scroll down to read more</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>

            {/* Signature paired with an embossed mini crimson-gold wax seal emblem */}
            <div className="mt-4 sm:mt-5 flex items-center justify-end gap-3.5 relative z-10">
              <span
                className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-[0_6px_14px_rgba(122,20,52,0.32)] ring-2 ring-[#f3d493]/70 anim-letter-seal-pop shrink-0"
                style={{
                  background: `radial-gradient(circle at 32% 28%, #e44e7e 0%, ${theme.accent} 62%, ${theme.accentDark} 100%)`,
                }}
                aria-hidden="true"
              >
                <SealIcon id={draft.seal} className="w-4 h-4" />
              </span>
              <p className="font-script text-3xl text-[#7a1c38]">
                — {yourName}
              </p>
            </div>

            {draft.voiceNoteDataUrl && (
              <div className="mt-7 pt-5 border-t border-[#ebd7c2] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className="w-11 h-11 rounded-full text-white flex items-center justify-center shadow cursor-pointer hover:scale-105 transition-transform"
                    style={{ backgroundColor: theme.accent }}
                    aria-label={playingVoice ? 'Pause voice note' : 'Play voice note'}
                  >
                    {playingVoice ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                  </button>
                  <div>
                    <p className="text-xs font-bold text-[#2c131d]">A voice note from {yourName}</p>
                    <p className="text-[11px] text-[#7c5c4c] tabular-nums">
                      {formatDuration(draft.voiceNoteDuration)}
                    </p>
                  </div>
                </div>
                {/* Animated live waveform bars */}
                <div className="flex items-end gap-1 h-6" aria-hidden="true">
                  {[0.4, 0.85, 0.6, 1, 0.5, 0.75, 0.45].map((h, i) => (
                    <span
                      key={i}
                      className={`w-1 rounded-full ${playingVoice ? 'anim-bars' : ''}`}
                      style={{
                        height: `${Math.round(h * 22)}px`,
                        backgroundColor: theme.accent,
                        opacity: playingVoice ? 0.9 : 0.35,
                        animationDelay: `${i * 0.11}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          stopVoiceNote();
          soundEngine.playChime();
          onNext();
        }}
        className="mt-5 sm:mt-6 btn-berry px-8 py-3 rounded-2xl text-sm font-bold cursor-pointer shrink-0"
      >
        Read the promises →
      </button>
    </div>
  );
}

/* ---------------- ROOM 8: THE PROMISES (EXACT VIDEO 03:26-03:31 — NUMBERED CHECKLIST + CIRCULAR CRIMSON RUBBER STAMP + CONFETTI!) ---------------- */
export function PromisesRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const herName = draft.herName.trim() || 'Ananya';
  const yourName = draft.yourName.trim() || 'Rohan';
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const promises =
    draft.promises.length > 0 ? draft.promises : relationCopy.promisesDefaults;
  const [checked, setChecked] = useState<number[]>([]);
  const [sealed, setSealed] = useState(false);
  const allChecked = checked.length === promises.length;

  const toggle = (idx: number) => {
    if (sealed) return;
    setChecked((prev) => {
      const next = prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx];
      soundEngine.playPop();
      return next;
    });
  };

  const makeOfficial = () => {
    if (!allChecked || sealed) return;
    setSealed(true);
    soundEngine.playStamp();
    soundEngine.playCelebration();
    window.setTimeout(() => {
      onNext();
    }, 1900);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-promises-dots px-5 py-10 sm:py-12 flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle delicate rose sprigs filling empty pastel corners */}
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="hidden sm:block w-24 sm:w-32 fixed top-16 -left-4 rotate-[164deg] pointer-events-none select-none opacity-75 anim-flower-sway"
        style={{ ['--br0' as string]: '162deg', ['--br1' as string]: '167deg', ['--dur' as string]: '9.2s' }}
      />
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-28 sm:w-36 fixed -bottom-4 -right-3 pointer-events-none select-none opacity-80 anim-flower-sway"
        style={{ ['--br0' as string]: '-2deg', ['--br1' as string]: '3deg', ['--dur' as string]: '8.4s' }}
      />
      {/* Celebratory confetti burst on stamp slam */}
      {sealed && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-30" aria-hidden="true">
          {Array.from({ length: 34 }).map((_, i) => {
            const ang = (i / 34) * Math.PI * 2;
            const d = 170 + (i % 5) * 65;
            return (
              <span
                key={i}
                className="w-2.5 h-2 rounded-xs absolute anim-confetti"
                style={{
                  backgroundColor: ['#d63a5f', '#f4b342', '#7cc28e', '#92bde8', '#e68bb5'][i % 5],
                  ['--tx' as string]: `${Math.round(Math.cos(ang) * d)}px`,
                  ['--ty' as string]: `${Math.round(Math.sin(ang) * d - 50)}px`,
                  ['--rot' as string]: `${(i % 2 === 0 ? 1 : -1) * 420}deg`,
                  ['--dur' as string]: '1.2s',
                }}
              />
            );
          })}
        </div>
      )}

      <div className="max-w-[460px] w-full flex flex-col items-center">
        <div className="text-center mb-3.5 sm:mb-5 anim-fade-up">
          <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
            Room 4 · The promises
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-[36px] text-[#2c131d] leading-tight">
            Tick the ones you’ll <span className="hl-butter">hold on to.</span>
          </h2>
        </div>

        {/* Dashed Cream Parchment Contract Card (exact video 03:26-03:30!) */}
        <div className="relative w-full bg-[#fffdf5] rounded-xs border-y-2 border-dashed border-[#decbc0] shadow-[0_18px_46px_rgba(92,48,30,0.12)] px-5 sm:px-7 py-4 sm:py-5">
          <div className="text-center pb-2 sm:pb-3 mb-1 sm:mb-2">
            <p className="font-display font-extrabold text-lg sm:text-xl text-[#2e1620]">Our Promises</p>
            <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#a37d72] mt-0.5">
              between {yourName} and {herName}
            </p>
          </div>

          <div className="divide-y divide-[#eee2d6]">
            {promises.map((promise, idx) => {
              const isDone = checked.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full flex items-center gap-3 py-2.5 sm:py-3 px-1 text-left transition-colors cursor-pointer hover:bg-[#fff6f8]"
                >
                  <span
                    className={`w-5 h-5 rounded-sm border-2 flex items-center justify-center shrink-0 transition-transform duration-150 ${
                      isDone ? 'bg-[#a82468] border-[#a82468] text-white scale-105' : 'border-[#d6c2cb] bg-white'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                  </span>
                  <span className="text-xs font-bold text-[#7d5563] tabular-nums">
                    {idx + 1}.
                  </span>
                  <span className={`font-hand text-[13.5px] sm:text-sm font-semibold leading-snug ${isDone ? 'text-[#2c131d]' : 'text-[#523540]'}`}>
                    {promise}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tilted Rectangular Double-Bordered Crimson Rubber Stamp (exact video 03:30!) */}
          {sealed && (
            <div
              className="pointer-events-none absolute left-1/2 top-[52%] px-5 py-2.5 rounded-sm border-[3px] border-[#c41f44] bg-[#fffaf4]/88 text-[#c41f44] text-center shadow-sm anim-rect-stamp z-20"
              aria-hidden="true"
            >
              <div className="border border-[#c41f44]/75 px-3 py-1">
                <p className="font-display font-extrabold text-xl tracking-[0.08em] uppercase leading-none">
                  Sealed
                </p>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase mt-0.5">
                  {draft.relation === 'bestie' ? 'for real' : 'with love'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action Button Placed BELOW the Card (exact video 03:28-03:30!) */}
        <button
          type="button"
          disabled={!allChecked}
          onClick={makeOfficial}
          className={`mt-4 sm:mt-5 w-full max-w-[300px] py-3 rounded-full text-sm font-bold transition-transform cursor-pointer ${
            sealed
              ? 'bg-[#e895b4] text-white shadow-none'
              : allChecked
                ? 'bg-gradient-to-b from-[#e84c88] to-[#c41e62] text-white shadow-[0_10px_24px_rgba(196,30,98,0.28)] hover:scale-[1.03]'
                : 'bg-[#e9b3c8] text-white/95 cursor-not-allowed'
          }`}
        >
          {sealed
            ? 'Sealed ✓'
            : allChecked
              ? 'Make it official'
              : `Tick every promise (${checked.length}/${promises.length})`}
        </button>

        {/* Cute Floating Museum Room Progress Dots Bar (exact video 03:28!) */}
        <div
          className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 border border-white shadow-xs"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((dot) => (
            <span
              key={dot}
              className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${
                dot <= 4
                  ? 'bg-[#e0487f] text-white shadow-xs'
                  : 'bg-[#f8e6ed] border border-dashed border-[#d8b4c4]'
              }`}
            >
              {dot <= 4 ? '♥' : ''}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playChime();
            onNext();
          }}
          className="mt-3 text-xs font-bold text-[#8c616e] hover:text-[#2c131d] underline underline-offset-4 cursor-pointer"
        >
          {sealed ? 'Go to flowers →' : 'Skip ahead →'}
        </button>
      </div>
    </div>
  );
}

/* ---------------- ROOM 9: THE FLOWER ROOM (LUSH GARDEN + BLOOMING FAN-OUT + TETHERED HORIZONTAL SWAY WITH MOVING SHADOW!) ---------------- */
const GARDEN_SPARKLES = [
  { left: '10%', top: '26%', size: 13, delay: '0s', dur: '4.4s', color: '#f4c762', glyph: '✦' },
  { left: '22%', top: '52%', size: 10, delay: '1.1s', dur: '3.9s', color: '#ffffff', glyph: '✧' },
  { left: '16%', top: '72%', size: 12, delay: '0.6s', dur: '4.8s', color: '#f3b6c9', glyph: '✦' },
  { left: '84%', top: '24%', size: 14, delay: '0.4s', dur: '4.1s', color: '#f6cf6f', glyph: '✦' },
  { left: '78%', top: '48%', size: 10, delay: '1.7s', dur: '3.8s', color: '#ffffff', glyph: '✧' },
  { left: '88%', top: '68%', size: 12, delay: '0.9s', dur: '4.6s', color: '#f2adc2', glyph: '✦' },
  { left: '34%', top: '18%', size: 9, delay: '2.1s', dur: '5.1s', color: '#f6d47d', glyph: '✧' },
  { left: '66%', top: '20%', size: 11, delay: '1.4s', dur: '4.3s', color: '#f6d47d', glyph: '✦' },
  { left: '50%', top: '14%', size: 8, delay: '0.8s', dur: '4.5s', color: '#ffffff', glyph: '✧' },
] as const;

const FAN_BLOOMS = [
  { src: ASSETS.bloomPeony, fx: '-128px', fy: '-72px', fr0: '-42deg', fr1: '-24deg', fr2: '-20deg', fs: 0.9, delay: '160ms', size: 'w-16 sm:w-22' },
  { src: ASSETS.bloomRose, fx: '126px', fy: '-76px', fr0: '42deg', fr1: '24deg', fr2: '18deg', fs: 0.88, delay: '220ms', size: 'w-16 sm:w-22' },
  { src: ASSETS.bloomCosmos, fx: '-104px', fy: '-124px', fr0: '-26deg', fr1: '-14deg', fr2: '-12deg', fs: 0.82, delay: '300ms', size: 'w-14 sm:w-18' },
  { src: ASSETS.bloomCosmos, fx: '104px', fy: '-122px', fr0: '26deg', fr1: '14deg', fr2: '12deg', fs: 0.82, delay: '340ms', size: 'w-14 sm:w-18' },
  { src: ASSETS.bloomPeony, fx: '0px', fy: '-130px', fr0: '-10deg', fr1: '4deg', fr2: '0deg', fs: 0.84, delay: '390ms', size: 'w-14 sm:w-18' },
] as const;

export function FlowerRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const herName = draft.herName.trim() || 'Ananya';
  const yourName = draft.yourName.trim() || 'Rohan';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petalsRef = useRef<
    {
      x: number;
      y: number;
      vx: number;
      vy: number;
      rot: number;
      vrot: number;
      size: number;
      spriteIdx: number;
      sway: number;
      burst?: boolean;
      alpha: number;
    }[]
  >([]);

  // Direct-DOM refs for 60fps tethered horizontal spring drag & real-time coupled shadow motion
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bouquetRigRef = useRef<HTMLDivElement | null>(null);
  const bloomsLayerRef = useRef<HTMLDivElement | null>(null);
  const ginghamLayerRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const contactShadowRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startClientX: 0,
    lastClientX: 0,
    lastTime: 0,
    totalMove: 0,
    offsetX: 0,
    velocityX: 0,
    springRaf: 0,
    lastFlickBurst: 0,
  });

  const [bloomed, setBloomed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [shaking, setShaking] = useState(false);

  const applyPose = (offsetX: number, velocityX: number) => {
    const pose = computeBouquetPose(offsetX, velocityX);
    if (bouquetRigRef.current) {
      bouquetRigRef.current.style.transform = `translate3d(${pose.translateX.toFixed(2)}px, ${pose.translateY.toFixed(2)}px, 0) rotate(${pose.rotateDeg.toFixed(2)}deg)`;
    }
    if (bloomsLayerRef.current) {
      bloomsLayerRef.current.style.transform = `translate3d(${pose.bloomParallaxX.toFixed(2)}px, 0, 0)`;
    }
    if (ginghamLayerRef.current) {
      ginghamLayerRef.current.style.transform = `translate3d(${pose.ginghamParallaxX.toFixed(2)}px, 0, 0)`;
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = `translate3d(calc(-50% + ${pose.shadowX.toFixed(2)}px), 0, 0) scaleX(${pose.shadowScaleX.toFixed(3)})`;
      shadowRef.current.style.opacity = pose.shadowOpacity.toFixed(3);
    }
    if (contactShadowRef.current) {
      contactShadowRef.current.style.transform = `translate3d(calc(-50% + ${pose.contactShadowX.toFixed(2)}px), 0, 0) scaleX(${pose.contactShadowScaleX.toFixed(3)})`;
    }
    if (tagRef.current) {
      tagRef.current.style.transform = `translate3d(-50%, 0, 0) rotate(${(-3 + pose.cardSwingDeg).toFixed(2)}deg)`;
    }
    if (stageRef.current) {
      stageRef.current.dataset.offsetX = pose.translateX.toFixed(1);
      stageRef.current.dataset.shadowX = pose.shadowX.toFixed(1);
    }
  };

  const burstFromBouquet = (count = 24, biasVx = 0) => {
    const sprites = getPetalAtlas().sprites;
    const rect = stageRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width * 0.5 + dragRef.current.offsetX : window.innerWidth * 0.5;
    const cy = rect ? rect.top + rect.height * 0.38 : window.innerHeight * 0.42;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      const spd = 95 + Math.random() * 245;
      petalsRef.current.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 65,
        vx: Math.cos(ang) * spd + biasVx * 0.16,
        vy: Math.sin(ang) * spd - 95,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6.2,
        size: 18 + Math.random() * 20,
        spriteIdx: Math.floor(Math.random() * sprites.length),
        sway: Math.random() * Math.PI * 2,
        burst: true,
        alpha: 0.98,
      });
    }
  };

  const stopSpring = () => {
    if (dragRef.current.springRaf) {
      cancelAnimationFrame(dragRef.current.springRaf);
      dragRef.current.springRaf = 0;
    }
  };

  const runSpringReturn = (initialVelocity = dragRef.current.velocityX) => {
    stopSpring();
    let state = { x: dragRef.current.offsetX, v: initialVelocity };
    let lastNow = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastNow) / 1000;
      lastNow = now;
      state = stepSpring(state, 0, dt, 185, 16);
      dragRef.current.offsetX = state.x;
      dragRef.current.velocityX = state.v;
      applyPose(state.x, state.v);

      if (Math.abs(state.x) > 0.18 || Math.abs(state.v) > 0.9) {
        dragRef.current.springRaf = requestAnimationFrame(tick);
      } else {
        dragRef.current.offsetX = 0;
        dragRef.current.velocityX = 0;
        applyPose(0, 0);
        dragRef.current.springRaf = 0;
      }
    };
    dragRef.current.springRaf = requestAnimationFrame(tick);
  };

  useEffect(() => {
    applyPose(0, 0);
    const t = window.setTimeout(() => {
      setBloomed(true);
      soundEngine.playBloom();
      // Graceful opening fountain of petals rising from the bouquet mouth
      burstFromBouquet(20, 0);
    }, 320);
    return () => {
      window.clearTimeout(t);
      stopSpring();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = getPetalAtlas().sprites;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    petalsRef.current = Array.from({ length: 22 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 16,
      vy: 20 + Math.random() * 34,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.4,
      size: 18 + Math.random() * 19,
      spriteIdx: i % sprites.length,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.8,
    }));

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000));
      last = now;
      ctx.clearRect(0, 0, width, height);

      const list = petalsRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.sway += dt * 1.85;
        p.x += (p.vx + Math.sin(p.sway) * 18) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        if (p.burst) {
          p.vx *= Math.exp(-2.1 * dt);
          p.vy = p.vy * Math.exp(-1.5 * dt) + 145 * dt;
          p.alpha -= dt * 0.58;
          if (p.alpha <= 0.02) {
            list.splice(i, 1);
            continue;
          }
        } else if (p.y > height + 36) {
          p.y = -36;
          p.x = Math.random() * width;
        }

        const sprite = sprites[p.spriteIdx % sprites.length];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const shakeBouquet = (biasVx = 0) => {
    setShaking(true);
    soundEngine.playBloom();
    window.setTimeout(() => setShaking(false), 480);
    burstFromBouquet(26, biasVx);
  };

  const getMaxOffset = () => (window.innerWidth < 640 ? 58 : 88);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    stopSpring();
    dragRef.current.active = true;
    dragRef.current.pointerId = e.pointerId;
    dragRef.current.startClientX = e.clientX;
    dragRef.current.lastClientX = e.clientX;
    dragRef.current.lastTime = performance.now();
    dragRef.current.totalMove = 0;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback for synthetic events without active pointer id
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || e.pointerId !== dragRef.current.pointerId) return;
    e.preventDefault();
    const now = performance.now();
    const dtSec = Math.max(0.008, (now - dragRef.current.lastTime) / 1000);
    const rawDx = e.clientX - dragRef.current.startClientX;
    const stepDx = e.clientX - dragRef.current.lastClientX;
    dragRef.current.totalMove += Math.abs(stepDx);
    dragRef.current.lastClientX = e.clientX;
    dragRef.current.lastTime = now;

    const clamped = rubberClamp(rawDx, getMaxOffset());
    const instV = Math.max(-900, Math.min(900, stepDx / dtSec));
    dragRef.current.offsetX = clamped;
    dragRef.current.velocityX = dragRef.current.velocityX * 0.55 + instV * 0.45;
    applyPose(clamped, dragRef.current.velocityX);

    // Playful shake loose a tiny drift of petals when swaying rapidly!
    if (Math.abs(instV) > 460 && now - dragRef.current.lastFlickBurst > 260) {
      dragRef.current.lastFlickBurst = now;
      burstFromBouquet(6, instV);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || e.pointerId !== dragRef.current.pointerId) return;
    dragRef.current.active = false;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Safe ignore
    }
    const wasTap = dragRef.current.totalMove < 10;
    const releaseVel = dragRef.current.velocityX;
    if (wasTap) {
      shakeBouquet(0);
      runSpringReturn(0);
    } else {
      if (Math.abs(releaseVel) > 260) {
        burstFromBouquet(16, releaseVel);
        soundEngine.playBloom();
      }
      runSpringReturn(releaseVel * 0.55);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      dragRef.current.offsetX = rubberClamp(-44, getMaxOffset());
      applyPose(dragRef.current.offsetX, -140);
      runSpringReturn(0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      dragRef.current.offsetX = rubberClamp(44, getMaxOffset());
      applyPose(dragRef.current.offsetX, 140);
      runSpringReturn(0);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      shakeBouquet(0);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-watercolor-paper px-4 sm:px-6 pt-14 pb-24 sm:pt-16 sm:pb-28 lg:pb-22 flex flex-col items-center justify-center text-center relative overflow-hidden select-none">
      {/* Warm diffused morning sunlight glow softly breathing across the ivory paper */}
      <div
        className="pointer-events-none fixed -top-24 left-1/2 w-[min(92vw,920px)] h-[520px] rounded-full z-0 anim-garden-sun"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(255, 248, 224, 0.92) 0%, rgba(253, 232, 236, 0.38) 46%, rgba(248, 242, 232, 0) 76%)',
        }}
        aria-hidden="true"
      />

      {/* Abundant Hand-Painted Watercolor Flower Garden Meadow ("phoolo ka bagicha") seamlessly on ivory paper */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-[1] anim-garden-meadow-in" aria-hidden="true">
        {/* Desktop / Tablet 16:9 overflowing cottage garden */}
        <img
          src={ASSETS.flowerGardenWide}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="no-img-drag hidden sm:block fixed inset-0 w-full h-full object-cover object-bottom mix-blend-multiply"
        />
        {/* Mobile 9:16 overflowing cottage garden */}
        <img
          src={ASSETS.flowerGardenTall}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="no-img-drag block sm:hidden fixed inset-0 w-full h-full object-cover object-bottom mix-blend-multiply"
        />

        {/* Delicate living watercolor rose boughs gently swaying in top corners on desktop */}
        <img
          src={ASSETS.cornerRose}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="no-img-drag hidden sm:block w-36 lg:w-48 fixed top-12 -left-8 rotate-[136deg] opacity-72 anim-flower-sway"
          style={{
            ['--br0' as string]: '134deg',
            ['--br1' as string]: '140deg',
            ['--dur' as string]: '9.2s',
          }}
        />
        <img
          src={ASSETS.cornerRose}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="no-img-drag hidden sm:block w-36 lg:w-48 fixed top-12 -right-8 -scale-x-100 rotate-[138deg] opacity-72 anim-flower-sway"
          style={{
            ['--br0' as string]: '136deg',
            ['--br1' as string]: '142deg',
            ['--dur' as string]: '8.7s',
          }}
        />

        {/* Two cute fluttering miniature watercolor butterflies curving gently above the meadow! */}
        <div className="fixed left-[12%] sm:left-[18%] top-[34%] sm:top-[30%] anim-butterfly-a will-change-transform">
          <svg width="34" height="26" viewBox="0 0 36 28" className="overflow-visible opacity-90 drop-shadow-[0_2px_4px_rgba(120,56,76,0.18)]">
            <g className="anim-wing-l" style={{ transformOrigin: '18px 14px' }}>
              <path d="M18 14 C10 2, 1 4, 3 13 C4 18, 12 18, 18 14 Z" fill="#f3a6bc" />
              <path d="M18 15 C11 16, 6 22, 10 25 C14 27, 17 20, 18 15 Z" fill="#e67f9e" />
            </g>
            <g className="anim-wing-r" style={{ transformOrigin: '18px 14px' }}>
              <path d="M18 14 C26 2, 35 4, 33 13 C32 18, 24 18, 18 14 Z" fill="#f7b7ca" />
              <path d="M18 15 C25 16, 30 22, 26 25 C22 27, 19 20, 18 15 Z" fill="#e889a6" />
            </g>
            <ellipse cx="18" cy="14" rx="1.4" ry="5.5" fill="#6b3b4b" />
          </svg>
        </div>

        <div className="fixed right-[10%] sm:right-[19%] top-[42%] sm:top-[36%] anim-butterfly-b will-change-transform">
          <svg width="28" height="22" viewBox="0 0 36 28" className="overflow-visible opacity-88 drop-shadow-[0_2px_4px_rgba(120,86,52,0.16)]">
            <g className="anim-wing-l" style={{ transformOrigin: '18px 14px' }}>
              <path d="M18 14 C10 2, 1 4, 3 13 C4 18, 12 18, 18 14 Z" fill="#f8d88e" />
              <path d="M18 15 C11 16, 6 22, 10 25 C14 27, 17 20, 18 15 Z" fill="#f0b65e" />
            </g>
            <g className="anim-wing-r" style={{ transformOrigin: '18px 14px' }}>
              <path d="M18 14 C26 2, 35 4, 33 13 C32 18, 24 18, 18 14 Z" fill="#fce1a2" />
              <path d="M18 15 C25 16, 30 22, 26 25 C22 27, 19 20, 18 15 Z" fill="#f2bf70" />
            </g>
            <ellipse cx="18" cy="14" rx="1.4" ry="5.5" fill="#6d4f32" />
          </svg>
        </div>

        {/* Tiny rising sunlit golden pollen motes drifting softly out of the flowerbed */}
        {[
          { left: '8%', bottom: '18%', px: '14px', dur: '6.4s', delay: '0s', s: 5 },
          { left: '16%', bottom: '14%', px: '-12px', dur: '7.1s', delay: '1.2s', s: 4 },
          { left: '26%', bottom: '10%', px: '18px', dur: '5.9s', delay: '2.1s', s: 5 },
          { left: '38%', bottom: '8%', px: '-10px', dur: '6.8s', delay: '0.6s', s: 4 },
          { left: '62%', bottom: '9%', px: '12px', dur: '6.3s', delay: '1.7s', s: 5 },
          { left: '74%', bottom: '12%', px: '-16px', dur: '7.4s', delay: '0.4s', s: 4 },
          { left: '84%', bottom: '16%', px: '14px', dur: '6.1s', delay: '2.5s', s: 5 },
          { left: '92%', bottom: '20%', px: '-14px', dur: '6.9s', delay: '1.0s', s: 4 },
        ].map((m, i) => (
          <span
            key={i}
            className="fixed rounded-full anim-garden-pollen"
            style={{
              left: m.left,
              bottom: m.bottom,
              width: `${m.s}px`,
              height: `${m.s}px`,
              background: 'radial-gradient(circle, #f7d06b 0%, rgba(247,208,107,0.15) 75%)',
              ['--px' as string]: m.px,
              ['--dur' as string]: m.dur,
              ['--delay' as string]: m.delay,
            }}
          />
        ))}

        {/* Soft twinkling golden garden sparkle stars */}
        {GARDEN_SPARKLES.map((sp, i) => (
          <span
            key={i}
            className="fixed anim-garden-sparkle leading-none select-none"
            style={{
              left: sp.left,
              top: sp.top,
              fontSize: `${sp.size}px`,
              color: sp.color,
              ['--delay' as string]: sp.delay,
              ['--dur' as string]: sp.dur,
            }}
          >
            {sp.glyph}
          </span>
        ))}
      </div>

      {/* Live falling & burst watercolor petals canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full z-20"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-lg mx-auto anim-fade-up flex flex-col items-center">
        <div className="relative z-30 mb-3 sm:mb-4">
          <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
            Room 5 · The flower room
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-[38px] text-[#2c131d] leading-tight">
            Flowers, <span className="hl-butter">for you.</span>
          </h2>
        </div>

        {/* Interactive Tethered Bouquet Stage — drag left/right to sway (shadow moves live!) or tap to shower petals */}
        <div
          ref={stageRef}
          role="group"
          tabIndex={0}
          data-bouquet-stage
          data-bloomed={bloomed ? 'true' : 'false'}
          data-offset-x="0.0"
          data-shadow-x="0.0"
          aria-label="Flower bouquet — drag left or right to sway, or tap to shake loose petals"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleKeyDown}
          onDragStart={(e) => e.preventDefault()}
          className={`no-img-drag relative mx-auto mt-1 sm:mt-2 w-[min(88vw,350px)] sm:w-[410px] h-[344px] sm:h-[404px] flex flex-col items-center justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c41e62]/40 rounded-3xl shrink-0 touch-pan-y ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Soft warm rose-gold halo blooming behind the bouquet */}
          <div
            className={`absolute bottom-10 left-1/2 w-[310px] sm:w-[390px] h-[310px] sm:h-[390px] rounded-full pointer-events-none ${
              bloomed ? 'anim-garden-halo' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255, 246, 224, 0.72) 0%, rgba(252, 206, 222, 0.36) 44%, rgba(252, 206, 222, 0) 74%)',
            }}
            aria-hidden="true"
          />

          {/* Dynamic Moving Ambient Ground Shadow — slides, stretches & softens live with the bouquet! */}
          <div
            ref={shadowRef}
            className="absolute bottom-[10px] left-1/2 w-[195px] sm:w-[235px] h-12 rounded-[100%] pointer-events-none will-change-[transform,opacity]"
            style={{
              transform: 'translate3d(-50%, 0, 0) scaleX(1)',
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(92,26,56,0.28) 0%, rgba(112,38,68,0.12) 48%, rgba(112,38,68,0) 76%)',
            }}
            aria-hidden="true"
          />
          {/* Dynamic Tight Contact Shadow directly beneath cone tip */}
          <div
            ref={contactShadowRef}
            className="absolute bottom-[18px] left-1/2 w-[92px] sm:w-[106px] h-5 rounded-[100%] pointer-events-none will-change-transform"
            style={{
              transform: 'translate3d(-50%, 0, 0) scaleX(1)',
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(74,18,44,0.34) 0%, rgba(74,18,44,0.1) 52%, rgba(74,18,44,0) 78%)',
            }}
            aria-hidden="true"
          />

          {/* Moving Bouquet Pivot Rig (rotates naturally from bottom center like held in hand!) */}
          <div
            ref={bouquetRigRef}
            className="relative w-full h-full flex flex-col items-center justify-end pointer-events-none will-change-transform"
            style={{ transformOrigin: '50% 94%' }}
          >
            <div
              className={`relative w-full h-full flex flex-col items-center justify-end ${
                shaking ? 'anim-cone-shake' : ''
              }`}
            >
              {/* Subtle pink-gingham back wrap tip peeking high behind the flowers (with subtle parallax!) */}
              <div
                ref={ginghamLayerRef}
                className="absolute inset-x-0 top-5 flex justify-center pointer-events-none z-0 will-change-transform"
              >
                <div
                  className={`w-26 sm:w-30 h-26 sm:h-30 rotate-45 bg-gingham-pink rounded-xs shadow-sm transition-all duration-700 ${
                    bloomed ? 'opacity-92 scale-100' : 'opacity-30 scale-70'
                  }`}
                />
              </div>

              {/* Parallax Flowers Layer: Staggered fan-out blooms bursting out of the cone + lush mixed hero bouquet! */}
              <div
                ref={bloomsLayerRef}
                className="absolute inset-0 pointer-events-none z-10 will-change-transform"
              >
                {/* Individual watercolor blooms fanning gracefully outward from inside the cone mouth! */}
                {bloomed &&
                  FAN_BLOOMS.map((b, idx) => (
                    <img
                      key={idx}
                      src={b.src}
                      alt=""
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className={`no-img-drag ${b.size} h-auto absolute left-1/2 bottom-[148px] sm:bottom-[178px] object-contain anim-bouquet-fan`}
                      style={{
                        ['--fx' as string]: b.fx,
                        ['--fy' as string]: b.fy,
                        ['--fr0' as string]: b.fr0,
                        ['--fr1' as string]: b.fr1,
                        ['--fr2' as string]: b.fr2,
                        ['--fs' as string]: String(b.fs),
                        ['--delay' as string]: b.delay,
                      }}
                    />
                  ))}

                {/* Lush Mixed Crimson/Blush/Blue Watercolor Bouquet Die-Cut Sticker unfurling right out of the cone */}
                <div
                  className={`absolute top-2 sm:top-3 left-1/2 w-[278px] sm:w-[368px] h-[256px] sm:h-[318px] flex items-center justify-center will-change-[transform,opacity] ${
                    bloomed ? 'anim-bouquet-hero-in' : 'opacity-0 -translate-x-1/2 translate-y-14 scale-50'
                  }`}
                >
                  <img
                    src={ASSETS.bouquetSticker}
                    alt={`Lush watercolor mixed flower bouquet for ${herName}`}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="no-img-drag w-full h-full object-contain anim-bouquet-breathe"
                    style={{
                      filter: 'drop-shadow(4px 10px 16px rgba(96,34,58,0.20))',
                    }}
                  />
                </div>
              </div>

              {/* Folded Angled Lilac-Pink Polka-Dot Crepe Cone Wrapper Overlapping Stems */}
              <div
                className="relative z-20 w-[166px] sm:w-[202px] h-[174px] sm:h-[202px] mb-5 anim-bouquet-cone-in"
                style={{
                  filter: 'drop-shadow(8px 16px 22px rgba(102,36,64,0.24))',
                }}
              >
                <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible">
                  <defs>
                    <pattern id="polkaLilacCone" width="16" height="16" patternUnits="userSpaceOnUse">
                      <circle cx="4" cy="4" r="1.9" fill="#6b2e52" opacity="0.22" />
                      <circle cx="12" cy="12" r="1.9" fill="#6b2e52" opacity="0.22" />
                    </pattern>
                    <linearGradient id="lilacWrap" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#c99cb6" />
                      <stop offset="52%" stopColor="#e2bcd2" />
                      <stop offset="100%" stopColor="#b884a2" />
                    </linearGradient>
                  </defs>
                  {/* Left & right angled paper wrap flaps */}
                  <polygon points="10,20 120,66 108,214 96,214" fill="url(#lilacWrap)" />
                  <polygon points="210,12 104,214 118,214 198,28" fill="#c08da9" />
                  <polygon points="10,20 206,12 118,214 102,214" fill="url(#lilacWrap)" />
                  <polygon points="10,20 206,12 118,214 102,214" fill="url(#polkaLilacCone)" />
                  <line x1="108" y1="48" x2="110" y2="210" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />

                  {/* Matte Deep-Berry Satin Ribbon Bow with gentle tail ribbons */}
                  <g transform="translate(110, 128)">
                    <path d="M-4 4 C-14 28, -28 42, -34 62 L-22 56 L-18 68 C-12 46, -4 26, 0 8 Z" fill="#9a1c50" />
                    <path d="M4 4 C14 28, 28 42, 34 62 L22 56 L18 68 C12 46, 4 26, 0 8 Z" fill="#b42561" />
                    <path d="M0 0 C-28 -28, -56 -4, -44 16 C-34 30, -10 14, 0 0 Z" fill="#a82058" />
                    <path d="M0 0 C28 -28, 56 -4, 44 16 C34 30, 10 14, 0 0 Z" fill="#bd2a68" />
                    <path d="M-12 2 C-24 -8, -32 0, -26 8" stroke="#e46e9e" strokeWidth="2.5" fill="none" opacity="0.45" strokeLinecap="round" />
                    <path d="M12 2 C24 -8, 32 0, 26 8" stroke="#e46e9e" strokeWidth="2.5" fill="none" opacity="0.45" strokeLinecap="round" />
                    <ellipse cx="0" cy="1" rx="11" ry="10" fill="#8d1849" />
                  </g>
                </svg>

                {/* Hanging White Stitched Note Card swinging smoothly with pendulum lag! */}
                {bloomed && (
                  <div
                    ref={tagRef}
                    style={{
                      transformOrigin: '50% 0%',
                      transform: 'translate3d(-50%, 0, 0) rotate(-3deg)',
                    }}
                    className="absolute -bottom-4 left-[54%] bg-[#fffdf8] border border-[#e9d5c9] rounded-xs px-3.5 sm:px-4 py-1.5 sm:py-2 shadow-[0_3px_6px_rgba(88,36,52,0.12),8px_16px_28px_rgba(92,38,54,0.2)] whitespace-nowrap will-change-transform"
                  >
                    <div className="border border-dashed border-[#f0dce0] px-2 py-0.5 text-center anim-bouquet-hint" style={{ animationDelay: '520ms' }}>
                      <p className="font-hand text-[10.5px] font-bold text-[#6c3b4a]">
                        For {herName}
                      </p>
                      <p className="font-hand text-[9px] text-[#9e5c6f]">
                        {draft.relation === 'bestie' ? `from ${yourName}` : `with love, ${yourName}`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-30 mt-2.5 text-xs font-semibold text-[#6e3d4f] bg-[#fffdf8]/92 px-4 py-1 rounded-full border border-[#ebd8cc] shadow-[0_3px_10px_rgba(92,48,58,0.09)] anim-bouquet-hint">
          Drag left–right to sway · tap to shower petals
        </p>

        <button
          type="button"
          onClick={() => {
            soundEngine.playChime();
            onNext();
          }}
          className="mt-3 px-9 sm:px-10 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#ef659a] to-[#d93d78] text-white text-sm font-bold shadow-[0_12px_24px_rgba(217,61,120,0.28)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          One last thing →
        </button>
      </div>
    </div>
  );
}

/* ---------------- ROOM 10: SOMETHING TO KEEP (EXACT VIDEO 03:44-03:56 — CONFETTI + LOCKED ODOMETER + TALL PASTEL KEEPSAKE CARD!) ---------------- */
export function FinaleRoom({
  draft,
  isEmbedded = false,
  onReplay,
  onEdit,
}: {
  draft: GiftDraft;
  isEmbedded?: boolean;
  onReplay: () => void;
  onEdit: () => void;
}) {
  const theme = getVibeTheme(draft.vibe);
  const occasion = getTailoredOccasionMeta(draft.occasion, draft.relation);
  const relation = getRelationMeta(draft.relation);
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const together = useMemo(
    () => calculateDaysTogether(draft.startMonth, draft.startYear),
    [draft.startMonth, draft.startYear],
  );
  const targetDays = together?.days ?? null;
  const herName = draft.herName.trim() || 'Ananya';
  const yourName = draft.yourName.trim() || 'Rohan';
  const quoteLine = draft.reasons[0]?.trim() || relationCopy.reasonsDefaults[0];
  const isBestie = draft.relation === 'bestie';

  const [displayDays, setDisplayDays] = useState(0);
  const settledRef = useRef(false);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Smooth rolling odometer that runs ONCE and locks solidly forever!
  useEffect(() => {
    if (targetDays === null) return;
    if (settledRef.current) {
      setDisplayDays(targetDays);
      return;
    }
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1350);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayDays(Math.round(targetDays * eased));
      if (p < 1 && !settledRef.current) {
        rafId = requestAnimationFrame(tick);
      } else {
        settledRef.current = true;
        setDisplayDays(targetDays);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetDays]);

  // Joyful arrival confetti burst matching video 03:45!
  useEffect(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const colors = ['#f47298', '#f5a623', '#b8194a', '#ffd1dc', '#7cc28e', '#92bde8'];
    const pieces = Array.from({ length: 95 }, (_, i) => ({
      x: width * 0.5 + (Math.random() - 0.5) * 280,
      y: height * 0.25 + (Math.random() - 0.5) * 120,
      vx: (Math.random() - 0.5) * 520,
      vy: -140 - Math.random() * 340,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 8,
      w: 7 + Math.random() * 7,
      h: 4 + Math.random() * 5,
      color: colors[i % colors.length],
      alpha: 1,
    }));

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      for (const p of pieces) {
        p.vx *= 0.985;
        p.vy += 390 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (elapsed > 2.2) p.alpha = Math.max(0, p.alpha - dt * 0.9);
        if (p.alpha > 0.02) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (elapsed < 3.6) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleDownloadKeepsake = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, '#fff5f8');
    grad.addColorStop(1, '#fce0eb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(70, 70, 940, 1210, 44);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.font = '700 28px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(occasion.label.toUpperCase(), 540, 230);

    ctx.fillStyle = '#6c1632';
    ctx.font = '700 104px "Great Vibes", cursive';
    ctx.fillText(`${herName} & ${yourName}`, 540, 390);

    if (together) {
      ctx.fillStyle = theme.accent;
      ctx.font = '700 96px "DynaPuff", sans-serif';
      ctx.fillText(together.days.toLocaleString(), 540, 580);
      ctx.fillStyle = '#8d5066';
      ctx.font = '700 26px "Nunito", sans-serif';
      ctx.fillText(
        isBestie ? 'DAYS OF FRIENDSHIP, AND COUNTING' : 'DAYS OF US, AND COUNTING',
        540,
        640,
      );
    }

    ctx.fillStyle = '#3a1f29';
    ctx.font = 'italic 36px "Shantell Sans", sans-serif';
    ctx.fillText(`“${quoteLine}”`, 540, 810);

    ctx.fillStyle = '#a65d75';
    ctx.font = '600 26px "Nunito", sans-serif';
    ctx.fillText(`made by hand, for one person · ${relation.phrase}`, 540, 1140);

    const link = document.createElement('a');
    link.download = `keepsake-${herName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    soundEngine.playPop();
  };

  return (
    <div className="min-h-[100dvh] w-full bg-finale-dots px-4 sm:px-6 pt-14 pb-5 sm:py-12 flex flex-col items-center justify-center relative overflow-hidden">
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none z-30"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[390px] flex flex-col items-center text-center anim-fade-scale">
        {/* Top Rolling Odometer Counter (video 03:46!) */}
        <p className="text-xs sm:text-sm font-extrabold text-[#5c1630] mb-0.5">
          {occasion.revealHeadline.replace(/\.$/, '')}, {herName}.
        </p>
        <p
          className="font-display font-extrabold text-4xl sm:text-[54px] tabular-nums leading-none text-[#e43b77]"
        >
          {together ? displayDays.toLocaleString() : '∞'}
        </p>
        <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#a36378] mt-1 mb-3.5 sm:mb-5">
          {together
            ? isBestie
              ? 'days of friendship, so far'
              : 'days of us, so far'
            : isBestie
              ? 'more chaos ahead'
              : 'days ahead of us'}
        </p>

        {/* Tall Pastel-Pink Keepsake Ticket Card (exact video 03:50!) */}
        <div className="w-full rounded-[22px] bg-gradient-to-b from-[#fff2f6] to-[#fbdce8] p-2 shadow-[0_22px_54px_rgba(124,36,64,0.16)] border border-white/90">
          <div className="rounded-[16px] border-[1.5px] border-dashed border-[#eab4c6] px-5 sm:px-6 py-5 sm:py-8 relative overflow-hidden">
            <span className="absolute top-4 left-4 text-pink-300/65 text-base" aria-hidden="true">♥</span>
            <span className="absolute top-12 right-5 text-pink-300/50 text-xs" aria-hidden="true">♥</span>
            <span className="absolute bottom-6 right-4 text-pink-300/65 text-lg" aria-hidden="true">♥</span>
            <span className="absolute bottom-14 left-5 text-pink-300/50 text-xs" aria-hidden="true">♥</span>

            <p className="text-[9.5px] font-bold tracking-[0.18em] uppercase text-[#b85a77] mb-1">
              {occasion.label}
            </p>
            <p className="font-script text-4xl sm:text-[48px] text-[#5c1630] leading-none mb-3.5 sm:mb-5">
              {herName} &amp; {yourName}
            </p>

            <p className="font-display font-extrabold text-3xl sm:text-[42px] tabular-nums leading-none text-[#e43b77]">
              {together ? displayDays.toLocaleString() : '∞'}
            </p>
            <p className="text-[9.5px] font-bold tracking-[0.16em] uppercase text-[#9c5a70] mt-1 mb-3.5 sm:mb-4">
              {isBestie ? 'days of friendship, and counting' : 'days of us, and counting'}
            </p>

            <p className="font-hand italic text-[13px] sm:text-sm text-[#4a2635] max-w-[260px] mx-auto leading-snug mb-3.5 sm:mb-5">
              “{quoteLine}”
            </p>

            <span className="inline-block text-2xl sm:text-3xl text-[#e2618e] mb-1 anim-heartbeat" aria-hidden="true">
              ♥
            </span>
            <p className="text-[10.5px] font-semibold text-[#9c6375]">
              {isBestie ? 'made for my favourite person' : 'made by hand, for one person'}
            </p>
          </div>
        </div>

        {/* Clean White Bottom Actions Box (exact video 03:48!) */}
        <div className="mt-4 sm:mt-5 w-full rounded-2xl bg-white/92 border border-white shadow-[0_14px_34px_rgba(124,36,64,0.12)] px-4 sm:px-5 py-3.5 sm:py-4 text-center space-y-2.5">
          <p className="text-xs sm:text-sm font-extrabold text-[#2c131d]">
            Happy with it?
          </p>
          <button
            type="button"
            onClick={handleDownloadKeepsake}
            className="w-full py-2.5 rounded-full bg-gradient-to-b from-[#e84582] to-[#c41b5e] text-white text-sm font-bold shadow-[0_10px_22px_rgba(196,27,94,0.28)] inline-flex items-center justify-center gap-2 hover:scale-[1.02] cursor-pointer transition-transform"
          >
            <Download className="w-4 h-4" />
            <span>Save keepsake</span>
          </button>
          {!isEmbedded && <FinaleHtmlDownloadButton draft={draft} />}
          <div className="flex items-center justify-center gap-4 pt-0.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4a2635] hover:text-[#c41b5e] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Watch it again</span>
            </button>
            {!isEmbedded && (
              <>
                <span className="text-[#dfc6d0]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onEdit}
                  className="text-xs font-bold text-[#8c5267] hover:text-[#2c131d] underline underline-offset-4 cursor-pointer"
                >
                  Edit gift
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FinaleHtmlDownloadButton({ draft }: { draft: GiftDraft }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const handleClick = async () => {
    if (status === 'loading') return;
    setStatus('loading');
    try {
      await downloadStandaloneHtml(draft);
      setStatus('done');
      soundEngine.playPop();
      window.setTimeout(() => setStatus('idle'), 2600);
    } catch {
      setStatus('error');
      window.setTimeout(() => setStatus('idle'), 3200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={status === 'loading'}
      className="w-full py-2.5 rounded-full border border-[#edd0db] bg-[#fff7fa] text-[#7a1e3e] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#fceaf1] cursor-pointer transition-colors disabled:opacity-70"
    >
      {status === 'loading' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : status === 'done' ? (
        <Check className="w-3.5 h-3.5 text-emerald-600" />
      ) : (
        <FileDown className="w-3.5 h-3.5" />
      )}
      <span>
        {status === 'loading'
          ? 'Packing HTML gift…'
          : status === 'done'
          ? 'HTML gift downloaded!'
          : status === 'error'
          ? 'Could not export HTML — try again'
          : 'Download HTML gift'}
      </span>
    </button>
  );
}
