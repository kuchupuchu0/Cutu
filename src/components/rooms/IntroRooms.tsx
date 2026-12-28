import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, RotateCcw, Sparkles } from 'lucide-react';
import {
  ASSETS,
  DEFAULT_SAMPLE_PHOTOS,
  DEFAULT_SCRATCH_PHOTOS,
  getRelationCopy,
  getTailoredOccasionMeta,
  getVibeTheme,
} from '../../constants/giftOptions';
import type { GiftDraft, PhotoItem } from '../../types/gift';
import { getShuffledPuzzleOrder, isPuzzleSolved, swapPuzzleTiles } from '../../utils/gift';
import { soundEngine } from '../../utils/audio';
import { getPetalAtlas } from '../../utils/petalAtlas';
import { CupidBowSvg } from '../Icons';
import { ArrowTreeCanvas } from './ArrowTreeCanvas';
import { FlowerCurtainCanvas } from './FlowerCurtainCanvas';

/* ---------------- Shared Cute Strawberry SVG ---------------- */
function StrawberrySvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 68" className={className} aria-hidden="true">
      {/* Body */}
      <path
        d="M32 62 C20 56 8 41 10 24 C12 12 22 12 32 14 C42 12 52 12 54 24 C56 41 44 56 32 62 Z"
        fill="#e84a5f"
      />
      {/* Highlight */}
      <path
        d="M18 24 C17 31 20 39 24 44"
        stroke="#ff9aa8"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />
      {/* Seeds */}
      {[
        [21, 25], [32, 23], [43, 25],
        [18, 35], [27, 34], [37, 34], [46, 35],
        [23, 44], [32, 43], [41, 44],
        [28, 52], [36, 52],
      ].map(([cx, cy], i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx="1.6"
          ry="2.6"
          fill="#ffe49c"
          transform={`rotate(${cx < 32 ? -10 : 10} ${cx} ${cy})`}
        />
      ))}
      {/* Leaves */}
      <path
        d="M32 16 C28 10 22 8 15 11 C19 15 23 18 28 17 C27 20 26 22 25 23 C28 21 30 19 32 18 C34 19 36 21 39 23 C38 22 37 20 36 17 C41 18 45 15 49 11 C42 8 36 10 32 16 Z"
        fill="#629e67"
      />
      {/* Stem */}
      <path d="M32 13 C32 8 34 5 36 4" stroke="#4f8354" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ---------------- Canvas Helper: Pre-Rendered Silk Rose-Petal Sprite ---------------- */
function drawPetalSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  rot: number,
  tilt = 0,
  alpha = 0.96,
) {
  const scaleY = Math.max(0.32, Math.abs(Math.cos(tilt)));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, scaleY);
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/* ---------------- ROOM 1: GIFT BOX -> WATERCOLOR BLOOM -> STORY -> GOLD LOCK -> SCRAPBOOK ---------------- */

export function GiftIntroRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const herName = draft.herName.trim() || 'Ananya';
  const yourName = draft.yourName.trim() || 'Rohan';
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const photos = draft.photos.length > 0 ? draft.photos : DEFAULT_SAMPLE_PHOTOS;

  // Pair photos into true 2-page spreads so LEFT & RIGHT pages show distinct memories!
  const spreads = useMemo(() => {
    const out: Array<{ left: PhotoItem | null; right: PhotoItem }> = [];
    if (photos.length <= 1) {
      out.push({ left: null, right: photos[0] });
      return out;
    }
    for (let i = 0; i < photos.length; i += 2) {
      const left = photos[i];
      const right = photos[i + 1] ?? photos[0];
      out.push({ left, right });
    }
    return out;
  }, [photos]);

  // Strict gated phase order matching video (01:38-02:01): rose carpet curtain -> story -> loading -> book
  const [gPhase, setGPhase] = useState<'curtain' | 'story' | 'loading' | 'book'>('curtain');
  const [scrolledDown, setScrolledDown] = useState(false);
  const [lockPopping, setLockPopping] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookOpening, setBookOpening] = useState(false);
  const [bookClosing, setBookClosing] = useState(false);
  const [bookClosed, setBookClosed] = useState(false);
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [curlingIdx, setCurlingIdx] = useState<number | null>(null);

  useEffect(() => {
    if (gPhase !== 'curtain') return;
    soundEngine.playBloom();
  }, [gPhase]);

  useEffect(() => {
    if (gPhase !== 'story') return;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const onWinScroll = () => {
      if (window.scrollY > 140) {
        setScrolledDown(true);
      }
    };
    window.addEventListener('scroll', onWinScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWinScroll);
  }, [gPhase]);

  const handleUnlock = () => {
    if (lockPopping || gPhase !== 'story') return;
    setLockPopping(true);
    soundEngine.playChime();
    window.setTimeout(() => {
      setGPhase('loading');
      window.setTimeout(() => {
        setGPhase('book');
        soundEngine.playPageFlip();
      }, 1200);
    }, 560);
  };

  const handleBookTap = () => {
    if (bookOpen || bookOpening || bookClosing) return;
    setBookClosed(false);
    setSpreadIdx(0);
    setBookOpening(true);
    soundEngine.playPageFlip();
    window.setTimeout(() => {
      setBookOpen(true);
      setBookOpening(false);
    }, 2280);
  };

  const handlePullBerry = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (curlingIdx !== null || bookClosing || bookOpening) return;
    // On the last spread, gently swing the gingham front cover shut and glide it back to center
    if (spreadIdx >= spreads.length - 1) {
      setBookClosing(true);
      soundEngine.playPageFlip();
      window.setTimeout(() => {
        setBookOpen(false);
        setBookClosing(false);
        setBookClosed(true);
        setSpreadIdx(0);
      }, 1960);
      return;
    }
    soundEngine.playPageFlip();
    const curr = spreadIdx;
    setCurlingIdx(curr);
    window.setTimeout(() => {
      setSpreadIdx((s) => Math.min(s + 1, spreads.length - 1));
      setCurlingIdx(null);
    }, 1320);
  };

  // PHASE 1: Silky 60fps dual-canvas watercolor rose curtain (zero DOM drop-shadow stutter on phone/tablet/HTML!)
  if (gPhase === 'curtain') {
    return <FlowerCurtainCanvas onComplete={() => setGPhase('story')} />;
  }

  // PHASE 4: Delicate Floral Wreath Loader between padlock unlock & scrapbook reveal
  if (gPhase === 'loading') {
    return (
      <div className="min-h-[100dvh] w-full bg-cream-room flex flex-col items-center justify-center px-6 text-center select-none">
        <div className="relative w-32 h-32 flex items-center justify-center anim-wreath-spin">
          {Array.from({ length: 8 }).map((_, i) => {
            const ang = (i / 8) * Math.PI * 2;
            return (
              <img
                key={i}
                src={i % 2 === 0 ? ASSETS.bloomPeony : ASSETS.bloomCosmos}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-11 h-11 object-contain mask-clean-white absolute"
                style={{
                  left: `${50 + Math.cos(ang) * 34}%`,
                  top: `${50 + Math.sin(ang) * 34}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            );
          })}
        </div>
        <p className="font-hand font-semibold text-base text-[#8a5562] mt-6 tracking-wide">
          Opening our book…
        </p>
      </div>
    );
  }

  // PHASE 5: Strawberry Gingham 3D Scrapbook (STRICTLY shown only AFTER unlocking!)
  if (gPhase === 'book') {
    return (
      <div className="min-h-[100dvh] w-full bg-cream-room flex flex-col items-center justify-center px-3 sm:px-6 pt-15 pb-5 sm:py-14 text-center relative overflow-hidden anim-fade-scale">
        {/* Soft corner blossom hints */}
        <img
          src={ASSETS.bloomPeony}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-28 sm:w-44 absolute -top-8 -right-8 opacity-35 mask-clean-white pointer-events-none"
        />
        <img
          src={ASSETS.bloomCosmos}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-24 sm:w-40 absolute -bottom-8 -left-8 opacity-35 mask-clean-white pointer-events-none"
        />

        <h2
          className="font-display font-extrabold text-[#7d4930] mb-6 sm:mb-9 tracking-tight anim-fade-up shrink-0"
          style={{ fontSize: 'clamp(1.55rem, 3.6vw, 2.75rem)' }}
        >
          See what {yourName} built for you
        </h2>

        {/* Interactive 3D Hinged Scrapbook — responsive sizing: compact on phone, generous on tablet, full lush size on laptop/desktop */}
        <div
          className={`relative perspective-1200 select-none shrink-0 ${
            bookOpen || bookOpening || bookClosing
              ? 'w-[min(94vw,860px)] h-[min(48dvh,320px)] min-h-[245px] sm:h-[min(54dvh,450px)] lg:h-[min(62dvh,520px)]'
              : 'w-[min(58vw,300px)] min-w-[235px] sm:w-[min(48vw,375px)] lg:w-[420px] h-[min(48dvh,320px)] min-h-[245px] sm:h-[min(54dvh,450px)] lg:h-[min(62dvh,520px)]'
          } ${bookClosing ? 'anim-book-glide-center' : ''}`}
        >
          {/* Soft layered tabletop ambient + contact shadows (pure radial-gradient, zero blur filter lag!) */}
          <div
            className="pointer-events-none absolute -bottom-8 rounded-[100%] -z-10"
            style={{
              left: bookClosing ? '75%' : '50%',
              width: bookOpen && !bookClosing ? '110%' : bookClosing ? '62%' : '122%',
              height: bookOpen && !bookClosing ? '60px' : '50px',
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(76,34,26,0.2) 0%, rgba(92,42,36,0.09) 40%, rgba(92,42,36,0) 74%)',
              transform: 'translateX(-50%)',
              transition: bookClosing ? 'left 1950ms cubic-bezier(0.28,0.08,0.22,1), width 1950ms cubic-bezier(0.28,0.08,0.22,1)' : 'none',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-3.5 rounded-[100%] -z-10"
            style={{
              left: bookClosing ? '75%' : '50%',
              width: bookOpen && !bookClosing ? '100%' : bookClosing ? '52%' : '104%',
              height: '24px',
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(62,24,18,0.18) 0%, rgba(74,30,24,0.06) 52%, rgba(74,30,24,0) 78%)',
              transform: 'translateX(-50%)',
              transition: bookClosing ? 'left 1950ms cubic-bezier(0.28,0.08,0.22,1), width 1950ms cubic-bezier(0.28,0.08,0.22,1)' : 'none',
            }}
            aria-hidden="true"
          />

          {/* Open Spread sits underneath so the swinging gingham front cover reveals ONLY the right page until it swings left! */}
          <div
            className={`w-full h-full flex relative overflow-visible transition-opacity duration-700 ${
              bookOpen || bookOpening || bookClosing ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {(() => {
              const isTurning = curlingIdx !== null;
              const isLastSpread = spreadIdx >= spreads.length - 1;
              const nextIdx = (spreadIdx + 1) % spreads.length;
              const currSpread = spreads[spreadIdx];
              const nextSpread = spreads[nextIdx];

              const renderLeftFace = (photo: PhotoItem | null, pageIdx: number) => {
                if (!photo) {
                  return (
                    <div className="w-full h-full border-[1.5px] border-dashed border-[#f295a7] flex flex-col items-center justify-center p-3 text-center">
                      <p className="font-hand font-semibold text-2xl sm:text-[42px] text-[#e15569] leading-tight">
                        {relationCopy.bookLeftTitle}
                      </p>
                      <p className="font-hand text-sm sm:text-xl text-[#665047] mt-1">
                        {relationCopy.bookLeftSub}
                      </p>
                      <div className="flex items-center justify-between w-full px-3 sm:px-8 mt-6">
                        <StrawberrySvg className="w-10 h-11 sm:w-14 sm:h-16 -rotate-12 anim-berry-bob" />
                        <StrawberrySvg className="w-10 h-11 sm:w-14 sm:h-16 rotate-12 anim-berry-bob" />
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    className="w-full h-full bg-white rounded-[2px] shadow-[0_2px_6px_rgba(68,36,28,0.08),6px_12px_26px_rgba(68,36,28,0.14)] p-2.5 sm:p-3.5 pb-8 sm:pb-11 flex flex-col relative"
                    style={{ transform: `rotate(${pageIdx % 2 === 0 ? -1.4 : 1.1}deg)` }}
                  >
                    <span
                      className="absolute -top-2.5 -left-2 w-12 sm:w-16 h-3.5 sm:h-4 bg-[#f298aa]/80 -rotate-[32deg] shadow-[0_2px_4px_rgba(92,42,54,0.12)] pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="flex-1 overflow-hidden bg-[#f8efe8]">
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption || 'Memory photo'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="font-hand text-xs sm:text-base text-[#4f3830] mt-2 truncate text-center">
                      {photo.caption || relationCopy.bookLeftTitle}
                    </p>
                    <span className="font-hand text-[10px] text-[#b47c88] text-center mt-0.5 tabular-nums">
                      {pageIdx + 1} / {spreads.length}
                    </span>
                  </div>
                );
              };

              const renderRightFace = (photo: PhotoItem, pageIdx: number) => (
                <div
                  className="w-full h-full bg-white rounded-[2px] shadow-[0_2px_6px_rgba(68,36,28,0.08),6px_12px_26px_rgba(68,36,28,0.15)] p-2.5 sm:p-3.5 pb-9 sm:pb-12 flex flex-col relative"
                  style={{ transform: `rotate(${pageIdx % 2 === 0 ? 1.2 : -1.0}deg)` }}
                >
                  <span
                    className="absolute -top-2.5 -right-2 w-12 sm:w-16 h-3.5 sm:h-4 bg-[#f298aa]/80 rotate-[38deg] shadow-[0_2px_4px_rgba(92,42,54,0.12)] pointer-events-none"
                    aria-hidden="true"
                  />
                  <div className="flex-1 overflow-hidden bg-[#f8efe8]">
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption || 'Memory photo'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="font-hand text-xs sm:text-base text-[#4f3830] mt-2.5 truncate text-center">
                    {photo.caption || 'One of my favourites'}
                  </p>
                </div>
              );

              return (
                <>
                  {/* Base Left Page — hidden during cover open/close so the inside cover swings cleanly over it */}
                  <div
                    className={`w-1/2 h-full bg-scrapbook-page p-3 sm:p-5 relative flex items-center justify-center border-l-[8px] border-y-[8px] border-[#f9dbe0] z-10 shadow-[-4px_6px_14px_rgba(78,42,32,0.08),-12px_28px_46px_rgba(78,42,32,0.16)] ${
                      bookOpen && !bookClosing ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {renderLeftFace(currSpread.left, spreadIdx)}
                  </div>

                  {/* Base Right Page (revealed smoothly under the lifting cover; shows NEXT right memory while flipping) */}
                  <div className="w-1/2 h-full bg-scrapbook-page p-3 sm:p-5 relative flex items-center justify-center border-r-[8px] border-y-[8px] border-[#f9dbe0] z-10 shadow-[4px_6px_14px_rgba(78,42,32,0.08),12px_28px_46px_rgba(78,42,32,0.18)]">
                    {renderRightFace(
                      isTurning ? nextSpread.right : currSpread.right,
                      isTurning ? nextIdx : spreadIdx,
                    )}
                  </div>

                  {/* True Physical Double-Sided Turning Sheet pivoting cleanly around the stitched center spine! */}
                  {isTurning && (
                    <div
                      key={`turn-sheet-${spreadIdx}`}
                      className="absolute top-0 bottom-0 left-1/2 w-1/2 preserve-3d anim-book-page-turn pointer-events-none z-30"
                      style={{ transformOrigin: 'left center' }}
                      aria-hidden="true"
                    >
                      {/* Front of sheet: current RIGHT photo on full cream scrapbook page */}
                      <div className="absolute inset-0 bg-scrapbook-page p-3 sm:p-5 flex items-center justify-center border-r-[8px] border-y-[8px] border-[#f9dbe0] backface-hidden shadow-[-1px_0_0_rgba(120,64,74,0.1)]">
                        {renderRightFace(currSpread.right, spreadIdx)}
                        <div className="absolute inset-0 bg-gradient-to-l from-[#3c1e24]/40 via-[#3c1e24]/10 to-transparent pointer-events-none anim-book-shade-front" />
                      </div>
                      {/* Back of sheet: NEXT spread LEFT photo landing flush on the left side! */}
                      <div
                        className="absolute inset-0 bg-scrapbook-page p-3 sm:p-5 flex items-center justify-center border-l-[8px] border-y-[8px] border-[#f9dbe0] backface-hidden shadow-[1px_0_0_rgba(120,64,74,0.1)]"
                        style={{ transform: 'rotateY(180deg)' }}
                      >
                        {renderLeftFace(nextSpread.left, nextIdx)}
                        <div className="absolute inset-0 bg-gradient-to-r from-[#3c1e24]/40 via-[#3c1e24]/10 to-transparent pointer-events-none anim-book-shade-back" />
                      </div>
                    </div>
                  )}

                  {/* Central stitched spine crease shadow (only visible once book is open!) */}
                  <div
                    className={`absolute left-1/2 top-0 bottom-0 w-11 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/[0.15] to-transparent pointer-events-none z-20 transition-opacity duration-500 ${
                      bookOpen && !bookClosing ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Cute strawberry pull tab + whisper hint (flips pages, then closes cover smoothly on the last spread!) */}
                  {bookOpen && !bookClosing && (
                    <div className="absolute -bottom-[60px] left-[75%] -translate-x-1/2 flex flex-col items-center z-40 anim-fade-up">
                      <button
                        type="button"
                        onClick={handlePullBerry}
                        disabled={isTurning}
                        aria-label={isLastSpread ? 'Pull strawberry to close storybook' : 'Pull strawberry to flip photo page'}
                        className="flex flex-col items-center cursor-pointer hover:translate-y-1 transition-transform disabled:opacity-65 disabled:cursor-default"
                      >
                        <div className="relative flex items-center justify-center drop-shadow-[0_4px_10px_rgba(92,40,36,0.24)]">
                          <StrawberrySvg className="w-13 h-15 anim-berry-bob" />
                          <span className="absolute top-[40%] font-hand font-bold text-white text-[10.5px] pointer-events-none">
                            {isLastSpread ? 'Close.' : 'Pull.'}
                          </span>
                        </div>
                      </button>
                      <p className="font-hand text-[11px] text-[#9e5f6e] whitespace-nowrap mt-0.5 pointer-events-none select-none">
                        {isLastSpread ? '↑ tap berry to close book' : '↑ tap berry for next page'}
                      </p>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Real Hinged 3D Front Cover — carries the active spread's LEFT photo on its inside back face so opening & closing match cleanly */}
          {(!bookOpen || bookClosing) && (
            <button
              type="button"
              onClick={handleBookTap}
              aria-label={bookClosed ? 'Re-open strawberry scrapbook' : 'Open strawberry scrapbook'}
              className={`absolute top-0 bottom-0 preserve-3d rounded-[2px] cursor-pointer focus:outline-none z-30 ${
                bookClosing
                  ? 'left-1/2 w-1/2 anim-book-cover-close pointer-events-none'
                  : bookOpening
                    ? 'left-1/2 w-1/2 anim-book-cover pointer-events-none'
                    : 'inset-0 w-full hover:-translate-y-1.5 transition-transform duration-300'
              }`}
              style={{ transformOrigin: 'left center' }}
            >
              {/* Outer Front Gingham Cover Face with soft multi-layered elevation shadow */}
              <div className="w-full h-full bg-gingham-pink border-l-[12px] border-l-[#f18f97] shadow-[0_6px_14px_rgba(78,34,28,0.12),18px_28px_46px_rgba(78,34,28,0.22),4px_4px_0_0_#f7d9df,7px_7px_0_0_#e9bcc5] p-2.5 rounded-[2px] backface-hidden">
                <div className="w-full h-full border-[1.5px] border-dashed border-white/95 flex flex-col items-center justify-center relative">
                  <div className="w-40 h-44 sm:w-52 sm:h-52 rounded-full bg-[#fffdf7] flex items-center justify-center gap-3 -mt-6 shadow-[0_8px_20px_rgba(120,48,60,0.08)]">
                    <StrawberrySvg className="w-12 h-14 sm:w-14 sm:h-16 -rotate-6 -translate-y-2 drop-shadow-[0_4px_8px_rgba(110,36,48,0.16)]" />
                    <StrawberrySvg className="w-14 h-16 sm:w-16 sm:h-[72px] rotate-6 translate-y-2 drop-shadow-[0_4px_8px_rgba(110,36,48,0.16)]" />
                  </div>
                  <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <span className="w-10 h-3.5 bg-[#9fc390]/90 -mb-1.5 relative z-10 shadow-xs" />
                    <div className="bg-[#fffdf7] px-6 sm:px-8 py-2.5 sm:py-3 rounded-[2px] shadow-[0_6px_14px_rgba(92,48,38,0.12),0_1px_3px_rgba(92,48,38,0.08)] rotate-[-1.5deg]">
                      <p className="font-hand font-semibold text-base sm:text-xl text-[#c2445a] leading-tight whitespace-nowrap">
                        {herName} + {yourName}
                      </p>
                      <p className="font-hand text-[11px] sm:text-xs text-[#70574a] tracking-wide mt-0.5 whitespace-nowrap">
                        {bookClosing
                          ? 'closing gently…'
                          : bookOpening
                            ? 'opening…'
                            : bookClosed
                              ? 'The end · tap to re-read'
                              : relationCopy.bookCoverSub}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Inside Cover Backside — holds active spread LEFT photo (current spread while closing, spread 0 while opening!) */}
              <div
                className="absolute inset-0 bg-scrapbook-page p-3 sm:p-5 flex items-center justify-center border-l-[8px] border-y-[8px] border-[#f9dbe0] backface-hidden rounded-[2px] shadow-[-4px_6px_14px_rgba(78,42,32,0.08),-12px_28px_46px_rgba(78,42,32,0.16)]"
                style={{ transform: 'rotateY(180deg)' }}
                aria-hidden="true"
              >
                {(() => {
                  const faceIdx = bookClosing ? spreadIdx : 0;
                  const insideLeft = spreads[faceIdx]?.left ?? null;
                  if (!insideLeft) {
                    return (
                      <div className="w-full h-full border-[1.5px] border-dashed border-[#f295a7] flex flex-col items-center justify-center p-3 text-center">
                        <p className="font-hand font-semibold text-2xl sm:text-[42px] text-[#e15569] leading-tight">
                          {relationCopy.bookLeftTitle}
                        </p>
                        <p className="font-hand text-sm sm:text-xl text-[#665047] mt-1">
                          {relationCopy.bookLeftSub}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div
                      className="w-full h-full bg-white rounded-[2px] shadow-[0_2px_6px_rgba(68,36,28,0.08),6px_12px_26px_rgba(68,36,28,0.14)] p-2.5 sm:p-3.5 pb-8 sm:pb-11 flex flex-col relative"
                      style={{ transform: `rotate(${faceIdx % 2 === 0 ? -1.4 : 1.1}deg)` }}
                    >
                      <span
                        className="absolute -top-2.5 -left-2 w-12 sm:w-16 h-3.5 sm:h-4 bg-[#f298aa]/80 -rotate-[32deg] shadow-[0_2px_4px_rgba(92,42,54,0.12)] pointer-events-none"
                        aria-hidden="true"
                      />
                      <div className="flex-1 overflow-hidden bg-[#f8efe8]">
                        <img
                          src={insideLeft.dataUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-hand text-xs sm:text-base text-[#4f3830] mt-2 truncate text-center">
                        {insideLeft.caption || relationCopy.bookLeftTitle}
                      </p>
                      <span className="font-hand text-[10px] text-[#b47c88] text-center mt-0.5 tabular-nums">
                        {faceIdx + 1} / {spreads.length}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playChime();
            onNext();
          }}
          className={`${bookOpen && !bookClosing ? 'mt-16 sm:mt-20 lg:mt-24' : 'mt-8 sm:mt-11 lg:mt-14'} px-10 sm:px-12 py-3 sm:py-3.5 rounded-full bg-[#7c122e] text-white font-bold text-sm shadow-[0_12px_24px_rgba(124,18,46,0.24)] hover:bg-[#931838] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0`}
        >
          Go in →
        </button>
      </div>
    );
  }

  // PHASE 3: Scrollable Story ("From me to you" -> Notepad -> Gold Heart Padlock — native document scroll for smooth mouse wheel & touch!)
  return (
    <div className="min-h-[100dvh] w-full bg-cream-room relative overflow-x-clip">
      {/* Dried roses corner photograph blending smoothly onto cream */}
      <img
        src={ASSETS.driedRoses}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-40 sm:w-64 md:w-72 absolute -top-2 -left-2 pointer-events-none select-none mix-blend-multiply mask-corner-tl anim-rose-in anim-rose-sway"
      />

      {/* Section 1: Hero illustration (staggered reveal matching seq_curtain.jpg!) */}
      <section className="min-h-[100dvh] flex flex-col items-center justify-center px-5 sm:px-6 pt-16 pb-10 text-center relative">
        <div className="max-w-xl mx-auto">
          <h1
            className="font-script text-[#9b0d0d] leading-[1.05] mb-2 anim-fade-up"
            style={{ fontSize: 'clamp(3.3rem, 7vw, 5.4rem)', animationDelay: '0.06s', animationFillMode: 'both' }}
          >
            From me to you.
          </h1>
          <p
            className="font-display font-semibold text-lg sm:text-2xl text-[#6e2438] mb-6 anim-fade-up"
            style={{ animationDelay: '0.26s', animationFillMode: 'both' }}
          >
            {relationCopy.introSubtitle}
          </p>

          <div
            className="relative mx-auto w-[280px] sm:w-[350px] aspect-square anim-fade-scale"
            style={{ animationDelay: '0.44s', animationFillMode: 'both' }}
          >
            <img
              src={ASSETS.coupleSitting}
              alt="The two of you, sitting together"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain mix-blend-multiply select-none anim-heart-float"
              style={{
                maskImage: 'radial-gradient(circle, black 54%, transparent 78%)',
                WebkitMaskImage: 'radial-gradient(circle, black 54%, transparent 78%)',
              }}
            />
          </div>

          <div className="flex items-center justify-center gap-4 text-[#c26e6e] text-xs mt-1" aria-hidden="true">
            <span className="anim-tree-twk" style={{ ['--delay' as string]: '0s' }}>✦</span>
            <span className="text-sm anim-heartbeat">♡</span>
            <span className="anim-tree-twk" style={{ ['--delay' as string]: '1.2s' }}>✦</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            window.scrollTo({
              top: window.innerHeight * 0.96,
              behavior: 'smooth',
            });
          }}
          className="mt-8 flex flex-col items-center gap-1 text-[#9e735c] text-xs font-semibold tracking-wide cursor-pointer anim-gentle-bounce"
        >
          <span>scroll</span>
          <ChevronDown className="w-4 h-4" />
        </button>
      </section>

      {/* Section 2: Lined notepad highlight card */}
      <section className="min-h-[82vh] flex flex-col items-center justify-center px-6 py-12">
        <div
          className={`w-full max-w-[540px] rounded-2xl bg-lined-paper border border-[#ecdabf] shadow-[0_18px_50px_rgba(120,76,48,0.12)] px-7 sm:px-12 py-12 text-center relative transition-all duration-700 ${
            scrolledDown ? 'opacity-100 translate-y-0 scale-100' : 'opacity-90 translate-y-4 scale-[0.98]'
          }`}
        >
          <span className="absolute top-4 left-5 text-[#d9a7a7] text-sm anim-heartbeat" aria-hidden="true">♥</span>
          <span className="absolute top-5 right-6 text-[#cba578] text-sm anim-tree-twk" aria-hidden="true">✧</span>
          <span className="absolute bottom-4 left-6 text-[#cba578] text-xs anim-tree-twk" aria-hidden="true">✦</span>
          <span className="absolute bottom-4 right-5 text-[#d9a7a7] text-sm anim-heartbeat" aria-hidden="true">♥</span>

          <p className="font-hand text-2xl sm:text-[34px] leading-[1.68] font-bold text-[#2b151a]">
            {relationCopy.notepadLine1Part1}
            <span className={`inline-block px-2 py-0 bg-[#f9b9c8]/72 text-[#d63e64] -rotate-[0.6deg] ${scrolledDown ? 'anim-pop-blur' : ''}`}>
              {relationCopy.notepadHighlight1}
            </span>
            {relationCopy.notepadLine1Part2}
            <span
              className={`inline-block px-2 py-0 bg-[#a9dfba]/75 text-[#2d8a4e] rotate-[0.5deg] ${scrolledDown ? 'anim-pop-blur' : ''}`}
              style={{ animationDelay: '0.18s' }}
            >
              {relationCopy.notepadHighlight2}
            </span>
            .
            <br />
            {relationCopy.notepadLine2Part1}
            <span
              className={`inline-block px-2 py-0 bg-[#f9b6ad]/78 text-[#d44432] -rotate-[0.4deg] ${scrolledDown ? 'anim-pop-blur' : ''}`}
              style={{ animationDelay: '0.35s' }}
            >
              {relationCopy.notepadHighlight3}
            </span>
            {relationCopy.notepadLine2Part2}
            <span
              className={`inline-block px-2 py-0 bg-[#eed08c]/82 text-[#8d5f10] rotate-[0.4deg] ${scrolledDown ? 'anim-pop-blur' : ''}`}
              style={{ animationDelay: '0.52s' }}
            >
              {relationCopy.notepadHighlight4}
            </span>
            .
          </p>
        </div>

        <p className="mt-10 text-xs font-semibold text-[#9e735c] anim-gentle-bounce">
          keep scrolling ↓
        </p>
      </section>

      {/* Gate Section: Antique Gold Heart Padlock — Scrapbook stays locked until clicked! */}
      <section className="min-h-[85vh] flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="relative w-40 h-40 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-[#d9b26f]/55 anim-ring-pulse" aria-hidden="true" />
          <span
            className="absolute inset-0 rounded-full border-2 border-[#d9b26f]/35 anim-ring-pulse"
            style={{ animationDelay: '1.1s' }}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={handleUnlock}
            aria-label="Tap to unlock our book"
            className={`relative z-10 w-28 h-28 flex items-center justify-center cursor-pointer focus:outline-none hover:scale-105 active:scale-95 transition-transform ${
              lockPopping ? 'anim-lock-pop' : 'anim-lock-bob'
            }`}
          >
            <img
              src={ASSETS.heartPadlock}
              alt="Antique gold heart padlock"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain mask-clean-white select-none drop-shadow-[0_12px_22px_rgba(140,90,40,0.28)]"
            />
          </button>
        </div>
        <p className="font-hand font-bold text-lg text-[#8a5540] mt-4">
          tap to open
        </p>
      </section>
    </div>
  );
}

/* ---------------- ROOM 2: EXACT VIDEO 02:04-02:32 UNIFIED CANVAS CHOREOGRAPHY ---------------- */
export function ArrowRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const firstLine = draft.firstLine.trim() || relationCopy.firstLineSuggestions[0];
  const yourName = draft.yourName.trim() || 'Rohan';
  const [phase, setPhase] = useState<'aim' | 'flying' | 'impact' | 'sequence' | 'treeReady'>('aim');
  const [seqStage, setSeqStage] = useState<'none' | 'firstLine' | 'band' | 'morph' | 'tree'>('none');
  const [impactAt, setImpactAt] = useState<number | null>(null);
  const [exiting, setExiting] = useState(false);
  const [pull, setPull] = useState(0);
  const [arrowLaunched, setArrowLaunched] = useState(false);
  const [aimGeom, setAimGeom] = useState<{
    tipX: number;
    tipY: number;
    hx: number;
    hy: number;
    angleDeg: number;
  }>({
    tipX: 0,
    tipY: 0,
    hx: 0,
    hy: 0,
    angleDeg: -48,
  });
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const bowRef = useRef<HTMLDivElement | null>(null);
  const heartRef = useRef<HTMLDivElement | null>(null);
  const [arrowPath, setArrowPath] = useState<{ sx: number; sy: number; ex: number; ey: number; angle: number } | null>(null);
  const heartCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Measure live bow-center -> heart-center vector so the bow rotates dead-center at the heart on EVERY viewport!
  useEffect(() => {
    if (phase !== 'aim' && phase !== 'flying' && phase !== 'impact') return;
    const measure = () => {
      const bRect = bowRef.current?.getBoundingClientRect();
      const hRect = heartRef.current?.getBoundingClientRect();
      if (!bRect || !hRect) return;
      const bx = bRect.left + bRect.width * 0.5;
      const by = bRect.top + bRect.height * 0.5;
      const hx = hRect.left + hRect.width * 0.5;
      const hy = hRect.top + hRect.height * 0.5;
      const rad = Math.atan2(hy - by, hx - bx);
      const angleDeg = (rad * 180) / Math.PI;
      const tipRadius = Math.max(bRect.width, bRect.height) * 0.34;
      setAimGeom({
        tipX: bx + Math.cos(rad) * tipRadius,
        tipY: by + Math.sin(rad) * tipRadius,
        hx,
        hy,
        angleDeg,
      });
    };
    const raf1 = requestAnimationFrame(measure);
    const t = window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [phase]);

  // Plush interactive volumetric target HEART built from 420 layered silk rose petals with live cursor scatter!
  useEffect(() => {
    if (phase !== 'aim' && phase !== 'flying' && phase !== 'impact') return;
    const canvas = heartCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = getPetalAtlas().sprites;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 320;
    const h = 290;
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const cx = w / 2;
    const cy = h * 0.48;
    const count = 420;
    const hPetals = Array.from({ length: count }, (_, i) => {
      const ha = ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
      const hb = ((Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1 + 1) % 1;
      const ang = (i * 2.39996) % (Math.PI * 2);
      const fill = Math.sqrt((i + 1) / count) * 0.99;
      const hx = 16 * Math.pow(Math.sin(ang), 3) * fill;
      const hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang)) * fill;
      const shadeIdx = hx < -2 && hy < -1
        ? (i % 2 === 0 ? 0 : 1)
        : fill > 0.72
          ? (i % 3) + 1
          : 3 + (i % 3);
      return {
        bx: cx + hx * 6.7 + (ha - 0.5) * 7,
        by: cy + hy * 6.3 + (hb - 0.5) * 7,
        size: 22 + ha * 22,
        rot: hb * Math.PI * 2,
        tilt: ha * 0.55,
        phase: hb * Math.PI * 2,
        sprite: sprites[(shadeIdx + Math.floor(hb * 3) * 6) % sprites.length],
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
      };
    });

    let pointerX = -9999;
    let pointerY = -9999;
    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) {
        pointerX = t.clientX;
        pointerY = t.clientY;
      }
    };
    const onClear = () => {
      pointerX = -9999;
      pointerY = -9999;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerleave', onClear);
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onClear);
    window.addEventListener('blur', onClear);

    let rafId = 0;
    let last = performance.now();
    const t0 = last;

    const renderHeart = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - last) / 1000));
      last = now;
      const elapsed = (now - t0) / 1000;
      const rect = canvas.getBoundingClientRect();
      const localPx = rect.width > 0 ? ((pointerX - rect.left) / rect.width) * w : -9999;
      const localPy = rect.height > 0 ? ((pointerY - rect.top) / rect.height) * h : -9999;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.filter = 'blur(14px)';
      ctx.fillStyle = 'rgba(140, 48, 72, 0.22)';
      ctx.beginPath();
      ctx.ellipse(w / 2 + 2, h * 0.56 + 10, 96, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const pull = 1 - Math.exp(-8.5 * dt);
      const damp = Math.exp(-7.2 * dt);
      const radius = 64;

      for (let i = 0; i < hPetals.length; i++) {
        const p = hPetals[i];
        const baseX = p.bx + Math.sin(elapsed * 1.4 + p.phase) * 1.3;
        const baseY = p.by + Math.cos(elapsed * 1.15 + p.phase) * 1.3;
        const mdx = baseX + p.ox - localPx;
        const mdy = baseY + p.oy - localPy;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < radius && mdist > 0.1) {
          const push = (1 - mdist / radius) * 260 * dt;
          p.vx += (mdx / mdist) * push;
          p.vy += (mdy / mdist) * push;
        }
        p.vx *= damp;
        p.vy *= damp;
        p.ox += -p.ox * pull + p.vx * dt * 6;
        p.oy += -p.oy * pull + p.vy * dt * 6;
        drawPetalSprite(
          ctx,
          p.sprite,
          baseX + p.ox,
          baseY + p.oy,
          p.size,
          p.rot + (p.ox - p.oy) * 0.015,
          p.tilt,
          0.98,
        );
      }

      rafId = requestAnimationFrame(renderHeart);
    };

    rafId = requestAnimationFrame(renderHeart);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onClear);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onClear);
      window.removeEventListener('blur', onClear);
    };
  }, [phase]);

  const shootArrow = () => {
    if (phase !== 'aim') return;
    soundEngine.playBowRelease();

    const bRect = bowRef.current?.getBoundingClientRect();
    const hRect = heartRef.current?.getBoundingClientRect();
    if (bRect && hRect) {
      const bx = bRect.left + bRect.width * 0.5;
      const by = bRect.top + bRect.height * 0.5;
      const ex = hRect.left + hRect.width * 0.5;
      const ey = hRect.top + hRect.height * 0.5;
      const rad = Math.atan2(ey - by, ex - bx);
      const angle = (rad * 180) / Math.PI;
      const tipRadius = Math.max(bRect.width, bRect.height) * 0.34;
      setArrowPath({
        sx: bx + Math.cos(rad) * tipRadius,
        sy: by + Math.sin(rad) * tipRadius,
        ex,
        ey,
        angle,
      });
    } else {
      setArrowPath({
        sx: aimGeom.tipX || window.innerWidth * 0.24,
        sy: aimGeom.tipY || window.innerHeight * 0.72,
        ex: aimGeom.hx || window.innerWidth * 0.5,
        ey: aimGeom.hy || window.innerHeight * 0.28,
        angle: aimGeom.angleDeg,
      });
    }

    setArrowLaunched(false);
    setPhase('flying');
    setPull(0);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setArrowLaunched(true));
    });

    window.setTimeout(() => {
      setPhase('impact');
      soundEngine.playChime();
      window.setTimeout(() => {
        setImpactAt(performance.now());
        setPhase('sequence');
      }, 280);
    }, 420);
  };

  const handleMilestone = (m: 'firstLine' | 'band' | 'morph' | 'tree') => {
    setSeqStage(m);
    if (m === 'firstLine') soundEngine.playPop();
    else if (m === 'band') soundEngine.playCelebration();
    else if (m === 'morph') soundEngine.playBloom();
  };

  const handleContinue = () => {
    if (exiting) return;
    setExiting(true);
    soundEngine.playChime();
    window.setTimeout(() => {
      onNext();
    }, 820);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (phase !== 'aim') return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current || phase !== 'aim') return;
    const dx = dragStartRef.current.x - e.clientX;
    const dy = e.clientY - dragStartRef.current.y;
    const dist = Math.min(1, Math.max(0, Math.hypot(dx, dy) / 110));
    setPull(dist);
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    if (pull > 0.22) {
      shootArrow();
    } else {
      setPull(0);
    }
  };

  return (
    <div className="h-[100dvh] w-full relative overflow-hidden flex flex-col items-center justify-center select-none bg-cotton-cream">
      {/* Consistent crisp vintage botanical pink roses pinned strictly top-right & bottom-right BEHIND the dusty-rose band canvas (exact seq_arrow_to_tree.jpg!) */}
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-28 sm:w-36 fixed top-12 -right-3 rotate-[172deg] -scale-x-100 pointer-events-none select-none z-10 opacity-95 will-change-transform anim-flower-sway"
        style={{ ['--br0' as string]: '170deg', ['--br1' as string]: '175deg', ['--dur' as string]: '9s' }}
      />
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-36 sm:w-44 fixed -bottom-5 -right-2 pointer-events-none select-none z-10 opacity-95 will-change-transform anim-flower-sway"
        style={{ ['--br0' as string]: '-2deg', ['--br1' as string]: '3deg', ['--dur' as string]: '8.4s' }}
      />
      {/* Subtle botanical sprig in upper-left empty margin so canvas feels balanced without crowding text */}
      <img
        src={ASSETS.cornerRose}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-24 sm:w-32 fixed top-24 -left-4 rotate-[168deg] pointer-events-none select-none z-10 opacity-75 will-change-transform anim-flower-sway"
        style={{ ['--br0' as string]: '165deg', ['--br1' as string]: '171deg', ['--dur' as string]: '9.6s' }}
      />

      {/* Unified 60fps Canvas Choreography: explosion -> swirling petal frame -> dusty-rose iris band -> bare twigs -> petals swarm into airy glassy heart tree! */}
      {(phase === 'sequence' || phase === 'treeReady') && (
        <ArrowTreeCanvas
          impactAt={impactAt}
          firstLine={firstLine}
          yourName={yourName}
          titleLine1={relationCopy.treeTitleLine1}
          titleLine2={relationCopy.treeTitleLine2}
          bandSubtitle={relationCopy.treeBandSub}
          onMilestone={handleMilestone}
          onTreeReady={() => setPhase('treeReady')}
        />
      )}

      {/* GPU-composited silky 60fps First Line Overlay (zero canvas shadowBlur stutter!) */}
      {phase === 'sequence' && seqStage === 'firstLine' && (
        <div
          className="fixed inset-0 z-30 pointer-events-none flex flex-col items-center justify-center px-6 text-center anim-arrow-firstline"
          aria-live="polite"
        >
          <div className="relative max-w-2xl">
            <span
              className="hidden sm:block absolute -left-10 -top-4 text-lg text-[#f7c866] anim-sparkle-twk"
              style={{ ['--delay' as string]: '0.15s' }}
              aria-hidden="true"
            >
              ✦
            </span>
            <p
              className="font-hand font-bold text-[#6c1836] leading-tight tracking-tight"
              style={{
                fontSize: 'clamp(1.65rem, 3.6vw, 2.85rem)',
                textShadow: '0 2px 18px rgba(255, 240, 228, 0.96), 0 0 8px rgba(255, 250, 244, 0.95)',
              }}
            >
              {firstLine}
            </p>
            <p
              className="mt-2 font-hand font-semibold text-[#8b3e52] anim-arrow-sig"
              style={{
                fontSize: 'clamp(1rem, 1.8vw, 1.28rem)',
                textShadow: '0 1px 10px rgba(255, 244, 236, 0.92)',
              }}
            >
              — {yourName}
            </p>
            <span
              className="hidden sm:block absolute -right-9 bottom-0 text-base text-[#f7c866] anim-sparkle-twk"
              style={{ ['--delay' as string]: '0.55s' }}
              aria-hidden="true"
            >
              ✧
            </span>
          </div>
        </div>
      )}

      {/* GPU-composited silky 60fps Dusty-Rose Band Greeting + Shimmering Script + SVG Calligraphic Flourish */}
      {phase === 'sequence' && seqStage === 'band' && (
        <div
          className="fixed inset-0 z-30 pointer-events-none flex flex-col items-center justify-center px-6 text-center anim-arrow-band-wrap overflow-hidden"
          aria-live="polite"
        >
          {/* Delicate warm floating bokeh orbs (pure GPU transform/opacity) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {[
              { l: '18%', t: '30%', s: 68, d: '0s' },
              { l: '78%', t: '32%', s: 82, d: '0.8s' },
              { l: '26%', t: '68%', s: 56, d: '0.4s' },
              { l: '70%', t: '66%', s: 64, d: '1.1s' },
              { l: '50%', t: '24%', s: 52, d: '0.6s' },
            ].map((orb, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-[#ffe9cf]/15 anim-bokeh-drift"
                style={{
                  left: orb.l,
                  top: orb.t,
                  width: `${orb.s}px`,
                  height: `${orb.s}px`,
                  animationDelay: orb.d,
                }}
              />
            ))}
          </div>

          <div className="relative flex flex-col items-center justify-center max-w-3xl">
            {/* Twinkling decorative sparkles around greeting */}
            <span className="absolute -left-8 sm:-left-16 top-[16%] text-base sm:text-xl text-[#fff3d4] anim-sparkle-twk" style={{ ['--delay' as string]: '0.2s' }} aria-hidden="true">✦</span>
            <span className="absolute -right-8 sm:-right-16 top-[22%] text-sm sm:text-lg text-[#ffe8ba] anim-sparkle-twk" style={{ ['--delay' as string]: '0.65s' }} aria-hidden="true">✧</span>
            <span className="absolute -left-6 sm:-left-12 bottom-[18%] text-sm sm:text-lg text-[#fff0d0] anim-sparkle-twk" style={{ ['--delay' as string]: '0.95s' }} aria-hidden="true">✧</span>
            <span className="absolute -right-6 sm:-right-14 bottom-[14%] text-base sm:text-xl text-[#fff3d4] anim-sparkle-twk" style={{ ['--delay' as string]: '0.4s' }} aria-hidden="true">✦</span>

            <p
              className="font-hand font-bold text-[#fffaf4]/95 mb-1.5 sm:mb-2 anim-arrow-band-eye tracking-wide"
              style={{ fontSize: 'clamp(1rem, 2vw, 1.45rem)' }}
            >
              this one is for you…
            </p>

            <h2
              className="font-script leading-[0.94] drop-shadow-[0_6px_18px_rgba(72,14,34,0.28)] anim-arrow-band-l1"
              style={{ fontSize: 'clamp(3.6rem, 8.8vw, 6.8rem)' }}
            >
              <span className="text-pearl-shimmer px-2">{relationCopy.treeTitleLine1}</span>
            </h2>

            <h2
              className="font-script leading-[0.94] drop-shadow-[0_6px_18px_rgba(72,14,34,0.28)] anim-arrow-band-l2"
              style={{ fontSize: 'clamp(3.6rem, 8.8vw, 6.8rem)' }}
            >
              <span className="text-pearl-shimmer px-2">{relationCopy.treeTitleLine2}</span>
            </h2>

            {/* Silky crisp SVG calligraphic golden-rose underline drawn via GPU stroke-dashoffset */}
            <div className="relative w-[min(64vw,320px)] h-8 mt-4 mb-2.5 flex items-center justify-center" aria-hidden="true">
              <svg viewBox="0 0 320 32" className="w-full h-full overflow-visible" fill="none">
                <defs>
                  <linearGradient id="arrowFlourishGrad" x1="0" y1="0" x2="320" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ffe9b8" />
                    <stop offset="50%" stopColor="#f6c866" />
                    <stop offset="100%" stopColor="#ffd4db" />
                  </linearGradient>
                </defs>
                {/* Soft outer luminous glow stroke */}
                <path
                  d="M12 20 Q160 2 308 20"
                  stroke="#ffdf9a"
                  strokeWidth="9"
                  strokeLinecap="round"
                  opacity="0.32"
                  pathLength="100"
                  className="anim-flourish-draw"
                />
                {/* Crisp tapered calligraphic ribbon stroke */}
                <path
                  d="M12 20 Q160 2 308 20"
                  stroke="url(#arrowFlourishGrad)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  pathLength="100"
                  className="anim-flourish-draw"
                />
              </svg>
              <span className="absolute left-1/2 top-[22%] -translate-x-1/2 text-sm text-[#fff5d4] anim-flourish-star drop-shadow-[0_0_8px_rgba(255,226,140,0.9)]">
                ✦
              </span>
            </div>

            <p
              className="font-hand font-semibold text-[#fffaf4]/95 max-w-xl text-balance anim-arrow-band-sub"
              style={{ fontSize: 'clamp(0.95rem, 1.75vw, 1.25rem)' }}
            >
              {relationCopy.treeBandSub}
            </p>
          </div>
        </div>
      )}

      {/* AIM / FLYING / IMPACT STAGE — locked cleanly inside 100dvh with live bow-to-heart geometry */}
      {(phase === 'aim' || phase === 'flying' || phase === 'impact') && (
        <div className="relative z-10 w-full max-w-4xl h-[100dvh] flex flex-col items-center justify-between pt-16 pb-6 sm:pt-18 sm:pb-8 px-6">
          <div className="relative flex flex-col items-center shrink-0">
            <p className="font-display font-bold text-lg sm:text-2xl text-[#6e2438]/90 tracking-tight mb-3 sm:mb-4 relative z-0">
              someone made this, just for you
            </p>

            {/* Lush 210-petal Rose Target Heart */}
            <div
              ref={heartRef}
              className={`relative w-[184px] h-[168px] sm:w-[228px] sm:h-[206px] flex items-center justify-center ${
                phase === 'impact' ? 'anim-arrow-recoil' : 'anim-heart-float'
              }`}
            >
              <span
                className="absolute inset-[-14%] rounded-full pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(255,155,180,0.4) 0%, rgba(255,205,175,0.16) 52%, transparent 74%)',
                }}
                aria-hidden="true"
              />
              <canvas
                ref={heartCanvasRef}
                className="w-full h-full object-contain relative z-10 drop-shadow-[0_14px_24px_rgba(140,42,66,0.2)]"
                aria-label="A heart made of layered pink rose petals"
              />
            </div>
          </div>

          {/* Pixel-accurate dotted trajectory line rendered ONLY while pulling the bow (zero crooked idle line!) */}
          {phase === 'aim' && pull > 0.02 && aimGeom.hx > 0 && (
            <svg
              className="fixed inset-0 w-full h-full pointer-events-none z-20"
              aria-hidden="true"
            >
              <line
                x1={aimGeom.tipX}
                y1={aimGeom.tipY}
                x2={aimGeom.hx}
                y2={aimGeom.hy}
                stroke="#c98552"
                strokeWidth="2.4"
                strokeDasharray="6 9"
                strokeLinecap="round"
                opacity={Math.min(0.85, 0.25 + pull * 0.65)}
              />
              <circle
                cx={aimGeom.hx}
                cy={aimGeom.hy}
                r={6 + (1 - pull) * 8}
                fill="none"
                stroke="#d96b88"
                strokeWidth="1.6"
                opacity={Math.min(0.65, pull * 0.6)}
              />
            </svg>
          )}

          {/* Sculpted SVG wooden flying arrow gliding cleanly from exact bow tip straight into exact heart center */}
          {(phase === 'flying' || phase === 'impact') && arrowPath && (
            <svg
              viewBox="0 0 140 24"
              className="fixed w-28 h-5 pointer-events-none z-30 drop-shadow-[0_4px_10px_rgba(92,38,32,0.3)]"
              style={{
                left: 0,
                top: 0,
                transformOrigin: '100% 50%',
                transform: arrowLaunched
                  ? `translate3d(${arrowPath.ex - 112}px, ${arrowPath.ey - 10}px, 0) rotate(${arrowPath.angle}deg)`
                  : `translate3d(${arrowPath.sx - 112}px, ${arrowPath.sy - 10}px, 0) rotate(${arrowPath.angle}deg)`,
                transition: arrowLaunched ? 'transform 380ms cubic-bezier(0.2, 0.85, 0.3, 1)' : 'none',
              }}
              aria-hidden="true"
            >
              <line x1="12" y1="12" x2="118" y2="12" stroke="#8f5a36" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M22 12 L4 3 L26 6 L34 12 Z" fill="#ea8aa7" />
              <path d="M22 12 L4 21 L26 18 L34 12 Z" fill="#f7b7ca" />
              <path d="M136 12 C127 7, 121 1, 117 6 C115 8, 116 11, 120 12 C116 13, 115 16, 117 18 C121 23, 127 17, 136 12 Z" fill="#ecc06a" stroke="#b9872d" strokeWidth="1" />
            </svg>
          )}

          {/* Cupid Bow interactive zone lower-left — dynamically rotated dead-center at heart */}
          <div className="relative self-start ml-[8%] sm:ml-[18%] flex items-center shrink-0">
            <div
              ref={bowRef}
              className="relative w-28 h-28 sm:w-36 sm:h-36 cursor-grab active:cursor-grabbing touch-none transition-transform duration-100 ease-out"
              style={{
                transformOrigin: '50% 50%',
                transform: `rotate(${aimGeom.angleDeg}deg)`,
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              aria-label="Pull bow to shoot arrow"
            >
              <CupidBowSvg pullProgress={pull} />
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 text-center shrink-0">
            <p className="font-display font-semibold text-sm sm:text-base text-[#7c3f4d]">
              pull and let go
            </p>
            <button
              type="button"
              onClick={shootArrow}
              className="text-xs sm:text-sm font-bold text-[#7c1238] underline underline-offset-4 hover:text-[#b8194a] cursor-pointer"
            >
              Or tap to shoot
            </button>
          </div>
        </div>
      )}

      {/* Lower-left Editorial Block + Deep Burgundy Continue pill fading in smoothly once Heart Tree finishes gliding right (exact seq_arrow_to_tree.jpg Row 5-6!) */}
      {phase === 'treeReady' && (
        <div className="fixed inset-x-0 bottom-0 md:bottom-20 z-30 px-6 sm:px-14 lg:px-24 pb-10 md:pb-0 pointer-events-none">
          <div className="max-w-md text-center md:text-left mx-auto md:mx-0 space-y-1.5 anim-fade-up pointer-events-auto">
            <p className="font-hand font-semibold text-base sm:text-xl text-[#8d3048]">
              made for you, by hand
            </p>
            <h2
              className="font-hand font-bold text-[#7c0e36] leading-[1.06] tracking-tight"
              style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}
            >
              {`${relationCopy.treeTitleLine1} ${relationCopy.treeTitleLine2}`}
            </h2>
            <p className="font-hand font-semibold text-base sm:text-xl text-[#6e1e36] pt-0.5">
              {relationCopy.treeFooterSub}
            </p>
            <div className="pt-5">
              <button
                type="button"
                onClick={handleContinue}
                className="px-11 py-3 rounded-full bg-[#7a183b] hover:bg-[#931e48] text-white text-sm font-bold shadow-[0_10px_24px_rgba(122,24,59,0.28)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smooth dusty-rose curtain wipe straight into the burgundy museum door (seq_arrow_to_tree.jpg Row 6!) */}
      {exiting && (
        <div
          className="fixed inset-0 z-50 bg-[#b46b7e] pointer-events-none anim-foyer-wipe"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/* ---------------- ROOM 3: THE DOOR (EXACT 03_door.jpg & 04_hallway.jpg — SCALLOPED DECKLED ARCH, DOUBLE SAGE-MINT DOORS, FLORAL WREATH, VENETIAN FOYER) ---------------- */
function CutPaperArchContour({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 410"
      fill="none"
      className={`pointer-events-none select-none ${className ?? ''}`}
      aria-hidden="true"
    >
      {/* Subtle scalloped dashed shadow rings echoing the cut-paper arch layers */}
      <path
        d="M28 398 L28 188 A152 152 0 0 1 332 188 L332 398"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="12"
        strokeDasharray="1 18"
        strokeLinecap="round"
      />
      {/* Crisp deckled white torn-paper outline contours aligned cleanly to outer & middle pink arch rims */}
      <path
        d="M27 408 L26 340 L28 260 L27 190 A153 153 0 0 1 333 190 L334 270 L332 350 L333 408"
        stroke="rgba(255,255,255,0.86)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M46 408 L45 342 L47 265 L46 196 A134 134 0 0 1 314 196 L315 270 L313 345 L314 408"
        stroke="rgba(255,255,255,0.62)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PottedDaisy({ color, petalAlt, side }: { color: string; petalAlt: string; side: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 36 62"
      className={`w-7 sm:w-8 h-12 sm:h-14 absolute bottom-[18px] ${
        side === 'left' ? 'left-[8%]' : 'right-[8%]'
      } z-20 pointer-events-none select-none`}
      aria-hidden="true"
    >
      {/* Leaves */}
      <path d="M18 42 Q8 32 6 24 Q14 28 18 38" fill="#639a6d" />
      <path d="M18 42 Q28 32 30 24 Q22 28 18 38" fill="#52865b" />
      <line x1="18" y1="42" x2="18" y2="16" stroke="#53885c" strokeWidth="2.4" strokeLinecap="round" />
      {/* Tiny blossom */}
      <g transform="translate(18 16)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-7"
            rx="4.2"
            ry="5.5"
            fill={deg % 144 === 0 ? color : petalAlt}
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="3.4" fill="#ffe17d" />
      </g>
      {/* Terracotta pot */}
      <path d="M10 42 L26 42 L23 60 L13 60 Z" fill="#cb7c5c" />
      <rect x="8.5" y="39" width="19" height="4.5" rx="1.2" fill="#d98c6c" />
    </svg>
  );
}

const ARCH_WREATH_FLOWERS = [
  { x: 14, y: 50, color: '#f59ab2', core: '#ffd86e', delay: '0.05s' },
  { x: 20, y: 31, color: '#f8c1d4', core: '#fff1a8', delay: '0.12s' },
  { x: 35, y: 17, color: '#d7b5e8', core: '#ffe27c', delay: '0.18s' },
  { x: 50, y: 12, color: '#c3a8e5', core: '#ffe27c', delay: '0.24s' },
  { x: 66, y: 18, color: '#ffe3a8', core: '#f49bb4', delay: '0.3s' },
  { x: 80, y: 32, color: '#f49999', core: '#ffe8a8', delay: '0.36s' },
  { x: 86, y: 50, color: '#ffd996', core: '#ea869e', delay: '0.42s' },
] as const;

export function DoorRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const occasion = getTailoredOccasionMeta(draft.occasion, draft.relation);
  const herName = draft.herName.trim() || 'Ananya';
  const yourName = draft.yourName.trim() || 'Rohan';
  const [knocks, setKnocks] = useState(0);
  const [rattling, setRattling] = useState(false);
  const [ringKey, setRingKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [zooming, setZooming] = useState(false);
  const [inFoyer, setInFoyer] = useState(false);
  const [exitingFoyer, setExitingFoyer] = useState(false);
  const [zoomGeom, setZoomGeom] = useState<{ ox: number; oy: number; tx: number; ty: number; scale: number } | null>(null);
  const zoomWrapperRef = useRef<HTMLDivElement | null>(null);
  const doorOpeningRef = useRef<HTMLDivElement | null>(null);
  const knockingLockRef = useRef(false);

  const handleKnock = (e?: React.SyntheticEvent<HTMLElement>) => {
    // Always clear focus so clicking the lower edge or button never causes browser scroll/shift before zoom
    e?.currentTarget?.blur();
    if (open || zooming || inFoyer || knockingLockRef.current) return;
    const nextKnocks = knocks + 1;
    setKnocks(nextKnocks);
    setRingKey((k) => k + 1);
    soundEngine.playKnock();

    if (nextKnocks < 3) {
      setRattling(true);
      window.setTimeout(() => setRattling(false), 360);
    } else {
      knockingLockRef.current = true;
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      window.setTimeout(() => {
        setOpen(true);
        soundEngine.playBloom();
        // Wait for double doors to swing fully outward + pastel floral wreath bloom, then zoom straight dead-center into doorway!
        window.setTimeout(() => {
          const wEl = zoomWrapperRef.current;
          const dEl = doorOpeningRef.current;
          if (wEl && dEl) {
            const wRect = wEl.getBoundingClientRect();
            const dRect = dEl.getBoundingClientRect();
            // Strictly lock origin & translation to the EXACT geometric dead-center of the main doorway opening (never click coordinates!)
            const dCx = dRect.left + dRect.width * 0.5;
            const dCy = dRect.top + dRect.height * 0.5;
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const scaleToCover = Math.max(
              vw / Math.max(1, dRect.width),
              vh / Math.max(1, dRect.height),
            ) * 1.32;
            const ox = dCx - wRect.left;
            const oy = dCy - wRect.top;
            setZoomGeom({
              ox,
              oy,
              tx: vw * 0.5 - dCx,
              ty: vh * 0.5 - dCy,
              scale: Math.min(20, Math.max(10, scaleToCover)),
            });
          }
          window.requestAnimationFrame(() => setZooming(true));
          window.setTimeout(() => {
            setInFoyer(true);
            window.setTimeout(() => {
              setExitingFoyer(true);
              window.setTimeout(() => {
                onNext();
              }, 850);
            }, 4200);
          }, 1620);
        }, 1420);
      }, 280);
    }
  };

  // PHASE 2: Rich Berry-Magenta Venetian Plaster Foyer with Dropping Heart Garland Lights & Double Row of Growing Tulips (exact seq_door_walkin.jpg Row 3-4!)
  if (inFoyer) {
    const garlandColors = ['#fff6d8', '#ffd2e4', '#ffe79e', '#fff6d8', '#ffd2e4', '#ffe79e', '#fff6d8', '#ffd2e4', '#ffe79e', '#fff6d8', '#ffd2e4', '#ffe79e'];
    const tulipBackRow = ['#f6a3b0', '#ffe08a', '#f28799', '#ffc69c', '#f8b4c4', '#ffe59c', '#f28799', '#f6c2a8', '#f6a3b0', '#ffe08a', '#f28799', '#ffc69c', '#f8b4c4', '#ffe59c', '#f28799', '#f6c2a8'];
    const tulipFrontRow = ['#ffe08a', '#f47b96', '#ffb99c', '#f8c2d2', '#ffe59c', '#f28799', '#f6a3b0', '#ffe08a', '#f47b96', '#ffb99c', '#f8c2d2', '#ffe59c', '#f28799', '#f6a3b0', '#ffe08a', '#f47b96', '#ffb99c', '#f8c2d2'];
    return (
      <div
        onClick={onNext}
        className="min-h-[100dvh] w-full bg-[#8f2d59] flex flex-col items-center justify-center relative overflow-hidden cursor-pointer select-none"
      >
        {/* Bespoke Venetian plaster berry-magenta museum wall (cropped high so zero brown floor strip peeks behind tulips!) */}
        <img
          src={ASSETS.foyerWall}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[50%_18%] scale-[1.36] pointer-events-none"
        />
        {/* Seamless deep-berry wall shadow anchoring tulip rows cleanly along bottom edge */}
        <div
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#6b1e43] via-[#7f2650]/65 to-transparent pointer-events-none z-[5]"
          aria-hidden="true"
        />
        {/* 3D Side-Wall Corner Vignette Shadows matching seq_door_hifps.jpg */}
        <div
          className="absolute inset-y-0 left-0 w-[14%] bg-gradient-to-r from-[#2c0c1f]/70 via-[#4a1634]/28 to-transparent pointer-events-none z-[6]"
          aria-hidden="true"
        />
        <div
          className="absolute inset-y-0 right-0 w-[14%] bg-gradient-to-l from-[#2c0c1f]/70 via-[#4a1634]/28 to-transparent pointer-events-none z-[6]"
          aria-hidden="true"
        />

        {/* Top Glowing Heart Garland String Lights dropping down softly from the top edge */}
        <div className="absolute top-0 inset-x-0 h-28 pointer-events-none z-10 anim-garland-drop" aria-hidden="true">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-24">
            <path d="M0 24 Q180 78 360 28 T720 28 T1080 28 T1440 24" fill="none" stroke="rgba(255,245,230,0.74)" strokeWidth="2.2" />
          </svg>
          {garlandColors.map((c, i) => {
            const t = (i + 0.5) / garlandColors.length;
            const xPct = t * 100;
            const swag = (t * 4) % 1;
            const ySvg = 26 + 4 * swag * (1 - swag) * 28;
            const yPx = (ySvg / 100) * 96 - 10;
            return (
              <span
                key={i}
                className="absolute text-2xl sm:text-3xl -translate-x-1/2 anim-garland-glow"
                style={{
                  left: `${xPct}%`,
                  top: `${yPx}px`,
                  color: c,
                  ['--delay' as string]: `${i * 0.18}s`,
                  ['--dur' as string]: `${2.4 + (i % 3) * 0.45}s`,
                }}
              >
                ♥
              </span>
            );
          })}
        </div>

        {/* Soft Floating Wall Hearts */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
          {[
            { l: '12%', t: '38%', s: '28px', o: 0.16 },
            { l: '82%', t: '30%', s: '34px', o: 0.14 },
            { l: '26%', t: '66%', s: '22px', o: 0.18 },
            { l: '74%', t: '62%', s: '26px', o: 0.15 },
            { l: '48%', t: '24%', s: '18px', o: 0.16 },
            { l: '34%', t: '46%', s: '16px', o: 0.12 },
            { l: '66%', t: '42%', s: '20px', o: 0.14 },
          ].map((h, i) => (
            <span
              key={i}
              className="absolute text-white anim-heart-float"
              style={{ left: h.l, top: h.t, fontSize: h.s, opacity: h.o }}
            >
              ♥
            </span>
          ))}
        </div>

        {/* Centered Welcome Message fading gently upward after tulips pop */}
        <div
          className="relative z-20 text-center px-6 space-y-2 anim-pop-blur"
          style={{ animationDelay: '0.45s', animationFillMode: 'both' }}
        >
          <h2
            className="font-display font-extrabold text-white drop-shadow-[0_6px_26px_rgba(48,12,28,0.45)]"
            style={{ fontSize: 'clamp(2.4rem, 5.2vw, 4rem)' }}
          >
            Come in, {herName}.
          </h2>
          <p className="text-base sm:text-lg font-semibold text-white/92 drop-shadow-[0_2px_10px_rgba(48,12,28,0.35)]">
            Every room in here is about you.
          </p>
        </div>

        {/* Double Staggered Row of Growing Cute Paper Tulips rising up from bottom edge (exact seq_door_walkin.jpg Row 3-4!) */}
        <div className="absolute -bottom-1 inset-x-0 flex items-end justify-around px-1 pointer-events-none z-10 opacity-85" aria-hidden="true">
          {tulipBackRow.map((col, i) => (
            <div
              key={`back-${i}`}
              className="anim-tulip-grow -mx-1"
              style={{ ['--delay' as string]: `${0.08 + i * 0.03}s` }}
            >
              <svg
                viewBox="0 0 60 110"
                className="w-8 sm:w-12 h-20 sm:h-28 anim-tulip-sway"
                style={{
                  ['--tr0' as string]: `${i % 2 === 0 ? -3 : 3}deg`,
                  ['--tr1' as string]: `${i % 2 === 0 ? 4 : -3}deg`,
                  ['--delay' as string]: `${i * 0.14}s`,
                  ['--dur' as string]: `${3.8 + (i % 3) * 0.6}s`,
                }}
              >
                <path d="M30 110 L30 40" stroke="#457b52" strokeWidth="4" strokeLinecap="round" />
                <path d="M30 92 Q14 78 12 58 Q26 68 30 88" fill="#528e60" />
                <path d="M30 86 Q46 72 48 54 Q34 64 30 82" fill="#3f724b" />
                <path d="M14 34 C14 14 22 8 30 22 C38 8 46 14 46 34 C46 48 38 54 30 54 C22 54 14 48 14 34 Z" fill={col} />
              </svg>
            </div>
          ))}
        </div>
        <div className="absolute -bottom-2 inset-x-0 flex items-end justify-around px-0 pointer-events-none z-20" aria-hidden="true">
          {tulipFrontRow.map((col, i) => (
            <div
              key={`front-${i}`}
              className="anim-tulip-grow -mx-1"
              style={{ ['--delay' as string]: `${0.2 + i * 0.025}s` }}
            >
              <svg
                viewBox="0 0 60 110"
                className="w-7 sm:w-10 h-14 sm:h-20 anim-tulip-sway"
                style={{
                  ['--tr0' as string]: `${i % 2 === 0 ? 4 : -4}deg`,
                  ['--tr1' as string]: `${i % 2 === 0 ? -3 : 3}deg`,
                  ['--delay' as string]: `${0.3 + i * 0.16}s`,
                  ['--dur' as string]: `${3.2 + (i % 3) * 0.5}s`,
                }}
              >
                <path d="M30 110 L30 44" stroke="#538f60" strokeWidth="4.2" strokeLinecap="round" />
                <path d="M30 92 Q14 78 12 58 Q26 68 30 88" fill="#63a170" />
                <path d="M30 86 Q46 72 48 54 Q34 64 30 82" fill="#4f895b" />
                <path d="M14 34 C14 14 22 8 30 22 C38 8 46 14 46 34 C46 48 38 54 30 54 C22 54 14 48 14 34 Z" fill={col} />
              </svg>
            </div>
          ))}
        </div>

        {/* Smooth deep dark-plum fade-out dip into The Gallery (matches seq_door_hifps.jpg!) */}
        {exitingFoyer && (
          <div
            className="fixed inset-0 z-40 bg-[#2b0c1f] pointer-events-none anim-foyer-wipe"
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  // PHASE 1: Deep Burgundy Wall + Scalloped Deckled Cut-Paper Archway + Double Sage-Mint Doors (sized cleanly inside 100dvh!)
  return (
    <div
      className="h-[100dvh] w-full flex flex-col items-center justify-center px-5 pt-16 pb-5 sm:pt-18 sm:pb-6 text-center relative overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at 50% 42%, #6d2044 0%, #581634 58%, #441028 100%)',
      }}
    >
      <div className="flex flex-col items-center">
        <div
          className={`mb-2.5 sm:mb-3 space-y-1 max-w-md anim-fade-up shrink-0 transition-opacity duration-500 ${
            zooming ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/14 border border-white/20 text-white text-[10.5px] font-bold shadow-xs">
            {occasion.label}
          </span>
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-white/65">
            Closed to everyone. Except you.
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-[34px] text-white leading-tight">
            {yourName} built you a{' '}
            <span className="text-[#f59ec0] underline decoration-[#f59ec0]/80 decoration-[3px] underline-offset-[5px]">
              museum.
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-white/80">
            Knock three times. That’s the rule.
          </p>
        </div>

        {/* ONLY the archway + main doorway zooms — heading, dots, and bottom button never distort or shift the zoom center! */}
        <div
          ref={zoomWrapperRef}
          className={`relative w-[min(86vw,324px)] h-[min(51dvh,364px)] sm:w-[356px] sm:h-[404px] lg:w-[388px] lg:h-[440px] flex items-end justify-center mx-auto shrink-0 will-change-transform ${
            zooming ? 'anim-hallway-zoom z-20' : ''
          }`}
          style={
            zoomGeom
              ? {
                  transformOrigin: `${zoomGeom.ox}px ${zoomGeom.oy}px`,
                  ['--door-tx' as string]: `${zoomGeom.tx}px`,
                  ['--door-ty' as string]: `${zoomGeom.ty}px`,
                  ['--door-scale' as string]: String(zoomGeom.scale),
                }
              : undefined
          }
        >
          <CutPaperArchContour className="absolute inset-0 w-full h-full z-20 pointer-events-none" />

          {/* Outer scalloped pink paper layer 1 */}
          <div className="relative w-[86%] h-[92%] rounded-t-[165px] bg-[#a2406e] shadow-[0_24px_60px_rgba(18,3,12,0.5)] flex items-end justify-center">
            {/* Layer 2 */}
            <div className="w-[88%] h-[91%] rounded-t-[146px] bg-[#c86690] flex items-end justify-center">
              {/* Layer 3 */}
              <div className="w-[86%] h-[90%] rounded-t-[128px] bg-[#df93b2] flex items-end justify-center">
                {/* Layer 4 (inner cream striped wallpaper arch with potted flowers & tiny painted hearts!) */}
                <div
                  className="w-[84%] h-[89%] rounded-t-[110px] border-t-2 border-x-2 border-white/85 flex flex-col items-center justify-end relative overflow-hidden"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, #faf1ed 0px, #faf1ed 9px, #f2e1e0 9px, #f2e1e0 18px)',
                  }}
                >
                  {/* Tiny painted pastel hearts on wallpaper */}
                  {[
                    ['18%', '24%'], ['76%', '22%'], ['13%', '44%'], ['82%', '42%'],
                    ['26%', '12%'], ['68%', '12%'],
                  ].map(([lx, ty], i) => (
                    <span
                      key={i}
                      className="absolute text-[9px] text-[#e7a9bb]/75 pointer-events-none select-none"
                      style={{ left: lx, top: ty }}
                      aria-hidden="true"
                    >
                      ♥
                    </span>
                  ))}

                  {/* Pastel floral wreath blossoming around inner arch when opened (exact 04_hallway.jpg!) */}
                  {open && ARCH_WREATH_FLOWERS.map((fl, i) => (
                    <svg
                      key={i}
                      viewBox="0 0 28 28"
                      className="w-6 h-6 absolute -translate-x-1/2 -translate-y-1/2 z-30 anim-sticker-in pointer-events-none"
                      style={{
                        left: `${fl.x}%`,
                        top: `${fl.y}%`,
                        animationDelay: fl.delay,
                      }}
                      aria-hidden="true"
                    >
                      {[0, 72, 144, 216, 288].map((deg) => (
                        <circle
                          key={deg}
                          cx={14 + Math.cos((deg * Math.PI) / 180) * 6}
                          cy={14 + Math.sin((deg * Math.PI) / 180) * 6}
                          r="4.5"
                          fill={fl.color}
                        />
                      ))}
                      <circle cx="14" cy="14" r="3.4" fill={fl.core} />
                    </svg>
                  ))}

                  {/* Potted terracotta flowers flanking threshold */}
                  <PottedDaisy color="#f38fa6" petalAlt="#f9b5c5" side="left" />
                  <PottedDaisy color="#f6d57a" petalAlt="#fce7a4" side="right" />

                  {/* Warm wooden threshold ledge */}
                  <div
                    className="absolute bottom-0 inset-x-[4%] h-[19px] bg-[#dec09c] border-t border-[#c4a17a] z-10"
                    aria-hidden="true"
                  />

                  {/* Doorway container: sunlit fanlight + double sage-mint swinging doors + glowing magenta interior */}
                  <div className="relative w-[56%] h-[74%] mb-[18px] perspective-1200 flex flex-col">
                    {/* Golden Sunburst Arched Fanlight Window (always above doors!) */}
                    <div
                      className="relative w-full h-[30%] rounded-t-[80px] border-[3px] border-b-0 border-[#e7f4ef] overflow-hidden flex items-end justify-center shrink-0"
                      style={{
                        background: open || knocks > 0
                          ? 'radial-gradient(circle at 50% 100%, #fffbe0 0%, #fce89a 52%, #e6d8a6 100%)'
                          : 'linear-gradient(180deg, #ddeac8 0%, #f5e29e 100%)',
                      }}
                    >
                      <svg viewBox="0 0 120 64" className="w-full h-full" preserveAspectRatio="none" aria-hidden="true">
                        <line x1="60" y1="64" x2="60" y2="0" stroke="rgba(255,255,255,0.78)" strokeWidth="2.5" />
                        <line x1="60" y1="64" x2="18" y2="12" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                        <line x1="60" y1="64" x2="102" y2="12" stroke="rgba(255,255,255,0.72)" strokeWidth="2" />
                        <line x1="60" y1="64" x2="2" y2="38" stroke="rgba(255,255,255,0.68)" strokeWidth="2" />
                        <line x1="60" y1="64" x2="118" y2="38" stroke="rgba(255,255,255,0.68)" strokeWidth="2" />
                      </svg>
                    </div>

                    {/* Lower Double Door Opening with glowing deep-magenta room inside */}
                    <div
                      ref={doorOpeningRef}
                      onClick={(e) => handleKnock(e)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleKnock(e); }}
                      aria-label="Knock on the sage museum double doors"
                      className={`relative flex-1 flex cursor-pointer preserve-3d focus:outline-none ${
                        rattling ? 'anim-door-rattle' : ''
                      }`}
                    >
                      {/* Glowing Deep Magenta-Pink Interior Room revealed on 3rd knock */}
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{
                          background: open
                            ? 'linear-gradient(180deg, #b83d82 0%, #9b2d6d 62%, #d174a8 86%, #88225a 100%)'
                            : '#5d1c3d',
                        }}
                      >
                        {open && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
                            <span
                              className="w-28 h-28 rounded-full opacity-70"
                              style={{ background: 'radial-gradient(circle, rgba(255,228,242,0.85) 0%, rgba(255,228,242,0.3) 42%, rgba(255,228,242,0) 74%)' }}
                            />
                            <span className="absolute bottom-8 left-4 text-[9px] text-white/80 anim-tree-twk">✦</span>
                            <span className="absolute top-12 right-5 text-[10px] text-[#ffe6a8] anim-tree-twk" style={{ ['--delay' as string]: '0.3s' }}>✧</span>
                          </div>
                        )}
                      </div>

                      {/* LEFT Sage-Mint Double Door Leaf */}
                      <div
                        className={`door-leaf-l relative z-10 w-1/2 h-full border-t-[3px] border-l-[3px] border-r border-[#e4f3ec] flex flex-col justify-between p-[10%] ${
                          open ? 'is-open' : ''
                        }`}
                        style={{ background: 'linear-gradient(180deg, #a7d7c5 0%, #91cbb6 100%)' }}
                      >
                        <div className="w-full h-[46%] border border-[#6ca894]/50 bg-[#9ad2be]/45 rounded-[1px]" />
                        <div className="w-full h-[38%] border border-[#6ca894]/50 bg-[#9ad2be]/45 rounded-[1px]" />
                        {/* Small brass knob */}
                        <span
                          className="w-2 h-2 rounded-full bg-gradient-to-br from-[#fff2b2] to-[#be8a34] shadow-xs absolute right-[6%] top-[49%]"
                          aria-hidden="true"
                        />
                      </div>

                      {/* RIGHT Sage-Mint Double Door Leaf with Golden Heart Knocker */}
                      <div
                        className={`door-leaf-r relative z-10 w-1/2 h-full border-t-[3px] border-r-[3px] border-l border-[#e4f3ec] flex flex-col justify-between p-[10%] ${
                          open ? 'is-open' : ''
                        }`}
                        style={{ background: 'linear-gradient(180deg, #a7d7c5 0%, #91cbb6 100%)' }}
                      >
                        <div className="w-full h-[46%] border border-[#6ca894]/50 bg-[#9ad2be]/45 rounded-[1px]" />
                        <div className="w-full h-[38%] border border-[#6ca894]/50 bg-[#9ad2be]/45 rounded-[1px]" />
                        {/* Golden heart door knocker */}
                        <span
                          className="absolute left-[14%] top-[43%] text-[12px] text-[#e0b252] drop-shadow-[0_1px_2px_rgba(90,60,15,0.45)] select-none"
                          aria-hidden="true"
                        >
                          ♥
                        </span>
                        {/* Knock ripple */}
                        {ringKey > 0 && (
                          <span
                            key={ringKey}
                            className="absolute left-[-12px] top-[42%] w-8 h-8 rounded-full border-2 border-[#ffe28a] pointer-events-none anim-knock-ring"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Knock dots indicator */}
        <div
          className={`flex items-center gap-2.5 mt-3.5 mb-2.5 shrink-0 transition-opacity duration-300 ${
            zooming ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          aria-hidden="true"
        >
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`w-2.5 h-2.5 rounded-full border border-white/65 transition-all duration-300 ${
                knocks >= n ? 'bg-[#f4a7c4] border-[#f4a7c4] scale-115' : 'bg-transparent'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => handleKnock(e)}
          className={`px-8 py-2.5 rounded-full bg-[#e88fb0] text-[#3a1024] font-bold text-sm shadow-[0_8px_22px_rgba(0,0,0,0.22)] hover:bg-[#f2a4c2] hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 focus:outline-none ${
            zooming ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {open
            ? 'Come inside…'
            : knocks === 0
              ? 'Knock on the little door'
              : knocks === 1
                ? 'Knock again (2 left)'
                : 'One more knock!'}
        </button>
      </div>

      {/* Seamless berry-magenta portal glow dissolving cleanly into the Venetian foyer during final step-in */}
      {zooming && (
        <div
          className="fixed inset-0 z-30 pointer-events-none anim-door-portal"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #a5376d 0%, #8f2d59 68%, #7a224a 100%)',
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/* ---------------- ROOM 4: THE GALLERY (GOLD-FRAMED DIAGONAL SCRATCH + PLAQUE + CAROUSEL — video 02:44-02:55!) ---------------- */
function ScratchCard({
  photo,
  exhibitNumber,
  collectionName,
  onRevealed,
  forceReveal,
}: {
  photo: PhotoItem;
  exhibitNumber: number;
  collectionName: string;
  onRevealed: () => void;
  forceReveal: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const clearedRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const moveCountRef = useRef(0);
  const [revealed, setRevealed] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    clearedRef.current = false;
    setRevealed(false);
    setStarted(false);
    lastPtRef.current = null;
    moveCountRef.current = 0;
  }, [photo.id]);

  useEffect(() => {
    if (forceReveal && !revealed) {
      clearedRef.current = true;
      setRevealed(true);
      onRevealed();
    }
  }, [forceReveal, onRevealed, revealed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width * dpr));
    const h = Math.max(200, Math.round(rect.height * dpr));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Warm diagonal-striped metallic champagne-gold scratch foil (exact video 02:44!)
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#ead4a2');
    grad.addColorStop(0.5, '#e2c58a');
    grad.addColorStop(1, '#d3b272');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.34)';
    ctx.lineWidth = Math.max(14, w * 0.045);
    for (let x = -h; x < w + h; x += Math.max(46, w * 0.11)) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.72, h);
      ctx.stroke();
    }
    ctx.restore();

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
  }, [photo.id, revealed]);

  const checkProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas || clearedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let total = 0;
      let clear = 0;
      for (let i = 3; i < data.length; i += 116) {
        total += 1;
        if (data[i] < 40) clear += 1;
      }
      if (total > 0 && clear / total > 0.35) {
        clearedRef.current = true;
        setRevealed(true);
        soundEngine.playPop();
        onRevealed();
      }
    } catch {
      // Ignore security errors
    }
  };

  const scratchTo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || clearedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);
    const r = Math.max(18, canvas.width * 0.085);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';

    if (lastPtRef.current) {
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    lastPtRef.current = { x, y };

    moveCountRef.current += 1;
    if (moveCountRef.current % 8 === 0) checkProgress();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-[600px] mx-auto">
      {/* Ornate Brushed-Gold Museum Frame */}
      <div
        className="w-full p-2.5 sm:p-3 rounded-[4px] shadow-[0_22px_50px_rgba(88,52,24,0.22)]"
        style={{
          background: 'linear-gradient(135deg, #f2dd9d 0%, #c89f54 45%, #e6c67e 78%, #a67c37 100%)',
        }}
      >
        <div className="bg-white p-2 sm:p-2.5">
          <div className="relative aspect-[16/10] bg-[#f8efe8] overflow-hidden">
            <img
              src={photo.dataUrl}
              alt={photo.caption || 'Memory photo'}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover select-none transition-transform duration-700 ${
                revealed ? 'scale-100' : 'scale-[1.03]'
              }`}
            />
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none transition-opacity duration-500 ${
                revealed ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
              onPointerDown={(e) => {
                if (revealed) return;
                e.preventDefault();
                setStarted(true);
                drawingRef.current = true;
                lastPtRef.current = null;
                try {
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                scratchTo(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current || revealed) return;
                e.preventDefault();
                scratchTo(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                drawingRef.current = false;
                lastPtRef.current = null;
                checkProgress();
              }}
              onPointerCancel={() => {
                drawingRef.current = false;
                lastPtRef.current = null;
              }}
            />
            {!started && !revealed && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="font-hand text-base sm:text-lg font-bold text-[#4a3316]">
                  Scratch to see it
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Authentic Brass-Tan Museum Exhibit Plaque */}
      <div
        className="-mt-3 relative z-10 min-w-[230px] sm:min-w-[270px] px-6 py-2.5 rounded-sm text-center shadow-[0_8px_18px_rgba(88,52,24,0.18)] border border-[#c8a566]"
        style={{
          background: 'linear-gradient(180deg, #ead19a 0%, #d8b573 100%)',
        }}
      >
        <p className="font-serif-warm font-bold text-sm sm:text-base text-[#3f2612] leading-tight">
          {photo.caption || 'Untitled'}
        </p>
        <p className="text-[9.5px] font-bold tracking-[0.14em] uppercase text-[#6e4a23] mt-0.5 tabular-nums">
          EXHIBIT {exhibitNumber} · FROM THE {collectionName.toUpperCase()} COLLECTION
        </p>
      </div>
    </div>
  );
}

export function GalleryRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const photos =
    (draft.scratchPhotos?.length ?? 0) > 0
      ? draft.scratchPhotos
      : DEFAULT_SCRATCH_PHOTOS;
  const yourName = draft.yourName.trim() || 'Rohan';
  const [activeIdx, setActiveIdx] = useState(0);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);
  const [forceRevealAll, setForceRevealAll] = useState(false);

  const currentPhoto = photos[activeIdx] ?? photos[0];

  const markRevealed = (id: string) => {
    setRevealedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="min-h-[100dvh] w-full px-4 sm:px-6 pt-15 pb-5 sm:py-14 flex flex-col items-center justify-center relative overflow-hidden bg-gallery-glow">
      <div className="w-full max-w-2xl mx-auto text-center">
        <div className="mb-4 sm:mb-6 anim-fade-up">
          <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
            Room 1 · The gallery
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-[38px] text-[#2c131d] leading-tight">
            <span className="hl-butter">Our</span> photos
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#6c4d59]">
            Each one is covered. Rub your finger across to see it.
          </p>
        </div>

        <ScratchCard
          key={currentPhoto.id}
          photo={currentPhoto}
          exhibitNumber={activeIdx + 1}
          collectionName={yourName}
          forceReveal={forceRevealAll || revealedIds.includes(currentPhoto.id)}
          onRevealed={() => markRevealed(currentPhoto.id)}
        />

        {/* Carousel Prev / Counter / Next */}
        {photos.length > 1 && (
          <div className="mt-4 sm:mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous photo"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#ebd7c8] text-[#4a2b36] flex items-center justify-center shadow-sm hover:bg-[#fff6f2] disabled:opacity-35 cursor-pointer"
            >
              ←
            </button>
            <span className="text-xs font-bold text-[#6c4d59] tabular-nums">
              {activeIdx + 1} / {photos.length}
            </span>
            <button
              type="button"
              disabled={activeIdx === photos.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(photos.length - 1, i + 1))}
              aria-label="Next photo"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#ebd7c8] text-[#4a2b36] flex items-center justify-center shadow-sm hover:bg-[#fff6f2] disabled:opacity-35 cursor-pointer"
            >
              →
            </button>
          </div>
        )}

        <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {!revealedIds.includes(currentPhoto.id) && (
            <button
              type="button"
              onClick={() => setForceRevealAll(true)}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-[#e3c6bd] bg-white text-xs font-bold text-[#4a2b36] hover:bg-[#fdf5f2] cursor-pointer"
            >
              Reveal
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playChime();
              onNext();
            }}
            className="btn-berry px-8 sm:px-9 py-2.5 sm:py-3 rounded-full text-sm font-bold cursor-pointer"
          >
            Keep walking →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- ROOM 5: THE RESTORATION DESK (3×3 PUZZLE) ---------------- */
export function RestorationRoom({
  draft,
  onNext,
}: {
  draft: GiftDraft;
  onNext: () => void;
}) {
  const imageSrc =
    draft.scratchPhotos?.[0]?.dataUrl ??
    draft.photos[0]?.dataUrl ??
    DEFAULT_SCRATCH_PHOTOS[0].dataUrl;
  const [order, setOrder] = useState<number[]>(() => getShuffledPuzzleOrder(9, 1402));
  const [selected, setSelected] = useState<number | null>(null);
  const [swappedPair, setSwappedPair] = useState<number[]>([]);
  const [peeking, setPeeking] = useState(false);
  const [moves, setMoves] = useState(0);
  const solved = isPuzzleSolved(order);

  const handleTileClick = (index: number) => {
    if (solved) return;
    if (selected === null) {
      setSelected(index);
      soundEngine.playTone(460, 0.08, 0.02, 'sine');
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    const nextOrder = swapPuzzleTiles(order, selected, index);
    setOrder(nextOrder);
    setSwappedPair([selected, index]);
    setSelected(null);
    setMoves((m) => m + 1);
    window.setTimeout(() => setSwappedPair([]), 360);
    if (isPuzzleSolved(nextOrder)) {
      soundEngine.playCelebration();
    } else {
      soundEngine.playPop();
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-cream-room px-4 sm:px-6 pt-15 pb-5 sm:py-14 flex flex-col items-center justify-center">
      <div className="max-w-lg w-full text-center">
        <p className="text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#a84a63] mb-0.5">
          Room 2 · The restoration desk
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-[36px] text-[#2c131d] leading-tight">
          This photo fell apart.
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#6c4d59] mb-4 sm:mb-5">
          Nine pieces. Tap two to swap them, or piece it together cleanly.
        </p>

        {/* 3x3 puzzle board with staggered drop-in, peek overlay, tumble swap, seamless snap-together + golden sheen victory */}
        <div
          className={`mx-auto w-[min(78vw,286px)] sm:w-[340px] lg:w-[390px] max-h-[45dvh] max-w-[45dvh] lg:max-h-none lg:max-w-none aspect-square rounded-2xl bg-white p-2.5 sm:p-3 shadow-[0_20px_50px_rgba(92,40,56,0.15)] border border-[#edd5cb] relative overflow-hidden ${
            solved ? 'anim-tile-win' : ''
          }`}
        >
          <div
            className={`grid grid-cols-3 grid-rows-3 w-full h-full transition-all duration-700 ${
              solved ? 'gap-0 rounded-xl overflow-hidden' : 'gap-1'
            }`}
          >
            {order.map((tileId, pos) => {
              const col = tileId % 3;
              const row = Math.floor(tileId / 3);
              const isSelected = selected === pos;
              const isTumbling = swappedPair.includes(pos);
              return (
                <button
                  key={pos}
                  type="button"
                  aria-label={`Puzzle tile ${pos + 1}`}
                  onClick={() => handleTileClick(pos)}
                  className={`relative overflow-hidden cursor-pointer transition-all duration-300 ${
                    solved ? 'rounded-none' : 'rounded-lg shadow-sm'
                  } ${
                    isSelected ? 'ring-3 ring-[#b8194a] scale-[0.93] z-10 shadow-lg' : 'hover:brightness-105'
                  } ${isTumbling ? 'anim-tile-tumble' : 'anim-tile-in'}`}
                  style={{
                    backgroundImage: `url(${imageSrc})`,
                    backgroundSize: '300% 300%',
                    backgroundPosition: `${col * 50}% ${row * 50}%`,
                    animationDelay: isTumbling ? '0s' : `${pos * 0.055}s`,
                  }}
                />
              );
            })}
          </div>

          {/* Hold-to-Peek original photo overlay */}
          <div
            className={`absolute inset-3 rounded-xl bg-cover bg-center pointer-events-none transition-opacity duration-200 z-20 ${
              peeking && !solved ? 'opacity-90' : 'opacity-0'
            }`}
            style={{ backgroundImage: `url(${imageSrc})` }}
            aria-hidden="true"
          />

          {/* Shimmering golden light sweep + sparkling burst on victory! */}
          {solved && (
            <>
              <div
                className="pointer-events-none absolute inset-0 z-20 anim-sheen-sweep"
                style={{
                  background: 'linear-gradient(105deg, transparent 20%, rgba(255,250,220,0.65) 50%, transparent 80%)',
                }}
                aria-hidden="true"
              />
              <div className="pointer-events-none absolute top-5 right-5 w-10 h-10 rounded-full bg-[#b8194a] text-white flex items-center justify-center shadow-lg z-30 anim-sticker-in">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center z-30 anim-fade-up">
                <span className="px-4 py-1.5 rounded-full bg-white/95 text-[#8d1438] font-hand font-bold text-xs shadow-md border border-[#f2d0dc]">
                  Just like we remember it
                </span>
              </div>
            </>
          )}
        </div>

        <p className="mt-3 text-xs font-semibold text-[#755863] tabular-nums">
          {solved ? `Restored perfectly in ${moves} moves.` : `Moves: ${moves}`}
        </p>

        <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          {!solved && (
            <>
              <button
                type="button"
                onPointerDown={() => setPeeking(true)}
                onPointerUp={() => setPeeking(false)}
                onPointerLeave={() => setPeeking(false)}
                onPointerCancel={() => setPeeking(false)}
                className="px-3.5 py-2 rounded-xl border border-[#e3c6bd] bg-white text-xs font-bold text-[#4a2b36] cursor-pointer hover:bg-[#fff6f2]"
              >
                Hold to peek
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrder(getShuffledPuzzleOrder(9));
                  setSelected(null);
                  setMoves(0);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e3c6bd] bg-white text-xs font-bold text-[#4a2b36] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrder([0, 1, 2, 3, 4, 5, 6, 7, 8]);
                  setSelected(null);
                  soundEngine.playCelebration();
                }}
                className="px-3.5 py-2 rounded-xl border border-[#e3c6bd] bg-white text-xs font-bold text-[#4a2b36] cursor-pointer"
              >
                Piece it together for me
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playChime();
              onNext();
            }}
            className="btn-berry px-7 sm:px-8 py-2.5 sm:py-3 rounded-2xl text-sm font-bold cursor-pointer"
          >
            {solved ? 'Keep walking →' : 'Next room →'}
          </button>
        </div>
      </div>
    </div>
  );
}
