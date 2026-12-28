import { useEffect, useState } from 'react';
import { DEMO_DRAFT, INITIAL_DRAFT } from './constants/giftOptions';
import type { AppView, GiftDraft } from './types/gift';
import { decodeGiftDraft } from './utils/gift';
import { soundEngine } from './utils/audio';
import { applyPaperTextureCssVar } from './utils/paperTexture';
import { WizardView } from './components/WizardView';
import { ReadyView } from './components/ReadyView';
import { PinLockView } from './components/PinLockView';
import { PetalNameReveal } from './components/PetalNameReveal';
import { MuseumView } from './components/MuseumView';

const STORAGE_KEY = 'museum_of_us_draft_v1';

function loadInitialState(): { draft: GiftDraft; view: AppView; step: number } {
  if (typeof window === 'undefined') {
    return { draft: INITIAL_DRAFT, view: 'wizard', step: 1 };
  }

  // Standalone exported HTML files embed the full gift payload inline
  const embedded = (window as Window & { __GIFT_EMBEDDED__?: Partial<GiftDraft> }).__GIFT_EMBEDDED__;
  if (embedded && typeof embedded === 'object') {
    const merged: GiftDraft = { ...INITIAL_DRAFT, ...embedded };
    return {
      draft: merged,
      view: merged.pin ? 'pin' : 'reveal',
      step: 7,
    };
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return { draft: DEMO_DRAFT, view: 'museum', step: 7 };
  }

  // Shared URL hash takes priority so links open straight into the gift lock screen
  const fromHash = decodeGiftDraft(window.location.hash);
  if (fromHash && fromHash.herName) {
    return {
      draft: { ...INITIAL_DRAFT, ...fromHash },
      view: fromHash.pin ? 'pin' : 'reveal',
      step: 7,
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GiftDraft>;
      return {
        draft: {
          ...INITIAL_DRAFT,
          ...parsed,
          photos: Array.isArray(parsed.photos) ? parsed.photos : [],
          scratchPhotos: Array.isArray(parsed.scratchPhotos) ? parsed.scratchPhotos : [],
        },
        view: 'wizard',
        step: 1,
      };
    }
  } catch {
    // Ignore storage read issues
  }

  return { draft: INITIAL_DRAFT, view: 'wizard', step: 1 };
}

function getInitialRoomIndex(): number {
  if (typeof window === 'undefined') return 0;
  const raw = new URLSearchParams(window.location.search).get('room');
  const parsed = raw !== null ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 9 ? parsed : 0;
}

export default function App() {
  const isEmbedded =
    typeof window !== 'undefined' &&
    Boolean((window as Window & { __GIFT_EMBEDDED__?: Partial<GiftDraft> }).__GIFT_EMBEDDED__);
  const initial = loadInitialState();
  const [draft, setDraft] = useState<GiftDraft>(initial.draft);
  const [view, setView] = useState<AppView>(initial.view);
  const [step, setStep] = useState<number>(initial.step);
  const [roomIndex, setRoomIndex] = useState<number>(getInitialRoomIndex);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  useEffect(() => {
    applyPaperTextureCssVar();
  }, []);

  useEffect(() => {
    const isEmbedded = Boolean(
      (window as Window & { __GIFT_EMBEDDED__?: Partial<GiftDraft> }).__GIFT_EMBEDDED__,
    );
    if (isEmbedded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      try {
        const lighter: GiftDraft = {
          ...draft,
          customMusicDataUrl: null,
          customMusicName: '',
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lighter));
      } catch {
        // Ignore quota errors gracefully; full draft stays live in memory and exports to HTML
      }
    }
  }, [draft]);

  useEffect(() => {
    soundEngine.setCustomMusic(draft.customMusicDataUrl);
  }, [draft.customMusicDataUrl]);

  useEffect(() => {
    soundEngine.setEnabled(soundOn);
    if (soundOn && (view === 'museum' || view === 'reveal')) {
      soundEngine.startAmbient();
    } else if (!soundOn || view === 'wizard' || view === 'ready') {
      soundEngine.stopAmbient();
    }
    return () => {
      if (view === 'wizard') soundEngine.stopAmbient();
    };
  }, [soundOn, view]);

  const updateDraft = (patch: Partial<GiftDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next && (view === 'museum' || view === 'reveal')) {
        soundEngine.startAmbient();
      }
      return next;
    });
  };

  return (
    <div data-view={view} className="min-h-[100dvh] w-full">
      {view === 'wizard' && (
        <WizardView
          draft={draft}
          step={step}
          onStepChange={setStep}
          onChange={updateDraft}
          onFinish={() => setView('ready')}
        />
      )}

      {view === 'ready' && (
        <ReadyView
          draft={draft}
          onPreview={() => setView(draft.pin ? 'pin' : 'reveal')}
          onEdit={() => {
            setStep(6);
            setView('wizard');
          }}
        />
      )}

      {view === 'pin' && (
        <PinLockView
          draft={draft}
          isEmbedded={isEmbedded}
          onUnlock={() => setView('reveal')}
          onBackToEdit={() => {
            if (!isEmbedded) setView('ready');
          }}
          onChangePin={() => {
            if (!isEmbedded) {
              setStep(7);
              setView('wizard');
            }
          }}
        />
      )}

      {view === 'reveal' && (
        <PetalNameReveal
          draft={draft}
          isEmbedded={isEmbedded}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onBack={() => {
            if (!isEmbedded) setView('ready');
          }}
          onOpenGift={() => {
            setRoomIndex(0);
            setView('museum');
          }}
        />
      )}

      {view === 'museum' && (
        <MuseumView
          draft={draft}
          isEmbedded={isEmbedded}
          roomIndex={roomIndex}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onRoomChange={setRoomIndex}
          onBackToReveal={() => setView('reveal')}
          onBackToEdit={() => {
            if (!isEmbedded) {
              setStep(1);
              setView('wizard');
            }
          }}
        />
      )}
    </div>
  );
}
