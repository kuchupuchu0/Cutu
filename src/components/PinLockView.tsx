import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Delete, Lock } from 'lucide-react';
import type { GiftDraft } from '../types/gift';
import { checkPinMatch } from '../utils/gift';
import { soundEngine } from '../utils/audio';

interface PinLockViewProps {
  draft: GiftDraft;
  isEmbedded?: boolean;
  onUnlock: () => void;
  onBackToEdit: () => void;
  onChangePin: () => void;
}

export function PinLockView({
  draft,
  isEmbedded = false,
  onUnlock,
  onBackToEdit,
  onChangePin,
}: PinLockViewProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [opening, setOpening] = useState(false);

  const herName = draft.herName.trim() || 'You';
  const yourName = draft.yourName.trim() || 'Someone';
  const length = draft.pinLength;

  const attemptUnlock = useCallback(
    (code: string) => {
      if (opening) return;
      if (code.length < length) {
        setError(`Enter all ${length} digits to open it.`);
        setShaking(true);
        window.setTimeout(() => setShaking(false), 400);
        return;
      }
      if (checkPinMatch(code, draft.pin)) {
        setError('');
        setOpening(true);
        soundEngine.playChime();
        window.setTimeout(() => onUnlock(), 580);
      } else {
        setError(`Not quite — ask ${yourName} if you need a hint.`);
        setShaking(true);
        soundEngine.playTone(190, 0.25, 0.04, 'triangle');
        window.setTimeout(() => {
          setShaking(false);
          setEntered('');
        }, 420);
      }
    },
    [draft.pin, length, onUnlock, opening, yourName]
  );

  const pushDigit = useCallback(
    (digit: string) => {
      if (opening) return;
      setError('');
      setEntered((prev) => {
        if (prev.length >= length) return prev;
        soundEngine.playTone(440 + prev.length * 45, 0.12, 0.025, 'sine');
        return prev + digit;
      });
    },
    [length, opening]
  );

  const popDigit = useCallback(() => {
    if (opening) return;
    setError('');
    setEntered((prev) => prev.slice(0, -1));
  }, [opening]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        popDigit();
      } else if (e.key === 'Enter') {
        attemptUnlock(entered);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attemptUnlock, entered, popDigit, pushDigit]);

  return (
    <div
      className={`min-h-[100dvh] w-full flex flex-col justify-between transition-opacity duration-500 ${
        opening ? 'opacity-0 scale-[1.02]' : 'opacity-100'
      }`}
      style={{
        background: 'linear-gradient(180deg, #fcf4f6 0%, #fdf9fa 52%, #fbf2f4 100%)',
      }}
    >
      {/* Top minimal chrome bar (hidden completely inside exported standalone gift HTML) */}
      {!isEmbedded ? (
        <header className="flex items-center justify-between px-6 py-4 text-xs font-semibold text-[#3a1f29]">
          <button
            type="button"
            onClick={onBackToEdit}
            className="inline-flex items-center gap-1.5 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to edit</span>
          </button>

          <span className="px-3 py-1 rounded-full bg-[#241322] text-white text-[10px] font-bold tracking-[0.16em] uppercase">
            Preview
          </span>

          <button
            type="button"
            onClick={onChangePin}
            className="hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Change PIN
          </button>
        </header>
      ) : (
        <div className="h-4" aria-hidden="true" />
      )}

      {/* Center split layout matching reference */}
      <div className="flex-1 flex flex-col justify-between w-full max-w-[1260px] mx-auto px-6 sm:px-14 py-8 sm:py-12">
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.2em] uppercase text-[#755863]">
          <span className="inline-flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Private</span>
          </span>
          <span>For her eyes only</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-end my-auto py-8">
          {/* Left massive recipient display */}
          <div className="space-y-6">
            <div>
              <p className="text-xl sm:text-2xl font-bold text-[#6e4b59] mb-1">A gift for</p>
              <h1
                className="font-display font-bold text-[#2b1021] leading-[0.95] tracking-tight break-words"
                style={{ fontSize: 'clamp(3.6rem, 9.5vw, 7.6rem)' }}
              >
                {herName}
              </h1>
            </div>
            <div className="h-px w-full bg-[#2b1021]/35" />
            <p className="text-[15px] text-[#755863] max-w-xs leading-relaxed">
              {yourName} locked this gift. Enter the {length}-digit PIN to open it.
            </p>
          </div>

          {/* Right minimalist keypad & underline slots */}
          <div className="w-full max-w-[340px] lg:ml-auto space-y-6">
            {/* Underline slots */}
            <div
              className={`flex items-center gap-3 sm:gap-4 ${shaking ? 'anim-shake' : ''}`}
              aria-live="polite"
            >
              {Array.from({ length }).map((_, idx) => {
                const digit = entered[idx];
                return (
                  <div
                    key={idx}
                    className="flex-1 h-12 border-b-2 flex items-center justify-center font-display text-3xl font-bold text-[#2b1021] transition-colors"
                    style={{
                      borderColor: digit ? '#2b1021' : 'rgba(117, 88, 99, 0.35)',
                    }}
                  >
                    {digit ?? ''}
                  </div>
                );
              })}
            </div>

            <div className="min-h-[22px] text-xs font-bold">
              {error ? (
                <p className="text-[#b8194a]" role="alert">
                  {error}
                </p>
              ) : opening ? (
                <p className="text-[#8a2370]">Opening your gift…</p>
              ) : draft.pinHint ? (
                <p className="text-[#6e4b59]">Hint: {draft.pinHint}</p>
              ) : null}
            </div>

            {/* Borderless numeric keypad */}
            <div className="grid grid-cols-3 gap-y-2 gap-x-4 text-center" role="group" aria-label="Number keys">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => pushDigit(d)}
                  className="h-13 rounded-2xl font-display text-2xl font-bold text-[#2b1021] hover:bg-[#f2dde3]/70 active:scale-95 transition-all cursor-pointer tabular-nums"
                >
                  {d}
                </button>
              ))}
              <div />
              <button
                type="button"
                onClick={() => pushDigit('0')}
                className="h-13 rounded-2xl font-display text-2xl font-bold text-[#2b1021] hover:bg-[#f2dde3]/70 active:scale-95 transition-all cursor-pointer tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                aria-label="Delete"
                onClick={popDigit}
                className="h-13 rounded-2xl flex items-center justify-center text-[#6e4b59] hover:text-[#2b1021] hover:bg-[#f2dde3]/70 active:scale-95 transition-all cursor-pointer"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => attemptUnlock(entered)}
                className="inline-flex items-center gap-3 pb-2 border-b border-[#2b1021]/60 text-sm font-semibold text-[#5b3d4a] hover:text-[#2b1021] hover:border-[#2b1021] transition-colors cursor-pointer"
              >
                <span>Open the gift</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#8f747f]">Don’t have it? Ask {yourName}.</span>
            </div>
          </div>
        </div>

        <div className="h-2" />
      </div>
    </div>
  );
}
