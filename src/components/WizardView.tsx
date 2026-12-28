import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Mic,
  Music,
  Play,
  Plus,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MONTHS,
  OCCASIONS,
  RELATIONS,
  SEALS,
  STICKERS,
  VIBES,
  WIZARD_STEPS,
  YEARS,
  getRelationCopy,
  getVibeTheme,
} from '../constants/giftOptions';
import type { GiftDraft, PhotoItem } from '../types/gift';
import {
  addCustomBoundedItem,
  canProceedStep,
  compressImageFile,
  formatDuration,
  toggleBoundedItem,
} from '../utils/gift';
import { EnvelopeFloatArt, OccasionIcon, RelationIcon, SealIcon, VibeIcon } from './Icons';

interface WizardViewProps {
  draft: GiftDraft;
  step: number;
  onStepChange: (nextStep: number) => void;
  onChange: (patch: Partial<GiftDraft>) => void;
  onFinish: () => void;
}

export function WizardView({ draft, step, onStepChange, onChange, onFinish }: WizardViewProps) {
  const theme = getVibeTheme(draft.vibe);
  const relationCopy = getRelationCopy(draft.relation, draft.occasion);
  const currentMeta = WIZARD_STEPS[step - 1] ?? WIZARD_STEPS[0];
  const isLockStep = step === 7;
  const displayTotal = isLockStep ? '07' : '06';
  const sidebarSteps = isLockStep ? WIZARD_STEPS : WIZARD_STEPS.slice(0, 6);

  const [customReason, setCustomReason] = useState('');
  const [customPromise, setCustomPromise] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [scratchPhotoError, setScratchPhotoError] = useState('');
  const [showPin, setShowPin] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scratchFileInputRef = useRef<HTMLInputElement | null>(null);
  const pinInputRef = useRef<HTMLInputElement | null>(null);

  // Voice recording & custom background music state
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState('');
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [voiceFileName, setVoiceFileName] = useState('');
  const [musicError, setMusicError] = useState('');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceInputRef = useRef<HTMLInputElement | null>(null);
  const musicPreviewRef = useRef<HTMLAudioElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const recSecondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (recTimerRef.current !== null) window.clearInterval(recTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (musicPreviewRef.current) {
        musicPreviewRef.current.pause();
      }
    };
  }, []);

  const handleMusicFile = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setMusicError('');
    const maxBytes = 4.5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMusicError('Please pick an audio file under 4.5 MB so it embeds smoothly inside the HTML gift.');
      return;
    }
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|ogg|aac|webm)$/i.test(file.name);
    if (!isAudio) {
      setMusicError('Please choose an MP3, WAV, M4A, or OGG audio file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (musicPreviewRef.current) {
          musicPreviewRef.current.pause();
          musicPreviewRef.current = null;
        }
        setIsPlayingMusic(false);
        onChange({
          customMusicDataUrl: reader.result,
          customMusicName: file.name,
        });
      }
    };
    reader.onerror = () => {
      setMusicError('Could not read that audio file. Please try another song.');
    };
    reader.readAsDataURL(file);
  };

  const handleToggleMusicPreview = () => {
    if (!draft.customMusicDataUrl) return;
    if (isPlayingMusic && musicPreviewRef.current) {
      musicPreviewRef.current.pause();
      setIsPlayingMusic(false);
      return;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPlayingVoice(false);
    }
    const audio = new Audio(draft.customMusicDataUrl);
    audio.volume = 0.5;
    audio.loop = true;
    musicPreviewRef.current = audio;
    audio.play().catch(() => {
      setIsPlayingMusic(false);
      setMusicError('Could not preview this audio file in the browser.');
    });
    setIsPlayingMusic(true);
  };

  const handleRemoveMusic = () => {
    if (musicPreviewRef.current) {
      musicPreviewRef.current.pause();
      musicPreviewRef.current = null;
    }
    setIsPlayingMusic(false);
    setMusicError('');
    if (musicInputRef.current) musicInputRef.current.value = '';
    onChange({ customMusicDataUrl: null, customMusicName: '' });
  };

  const herDisplay = draft.herName.trim() || 'her';
  const canNext = canProceedStep(step, draft);

  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError('');
    const picked = Array.from(files);
    const added: PhotoItem[] = [];
    for (const file of picked) {
      if (!file.type.startsWith('image/')) {
        setPhotoError('Please choose JPG, PNG, or WebP images.');
        continue;
      }
      try {
        const dataUrl = await compressImageFile(file, 900);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: '',
        });
      } catch {
        setPhotoError('Could not load one of those photos. Try another image.');
      }
    }
    if (added.length > 0) {
      onChange({ photos: [...draft.photos, ...added] });
    }
  };

  const handleScratchPhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setScratchPhotoError('');
    const current = draft.scratchPhotos ?? [];
    const picked = Array.from(files);
    const added: PhotoItem[] = [];
    for (const file of picked) {
      if (!file.type.startsWith('image/')) {
        setScratchPhotoError('Please choose JPG, PNG, or WebP images.');
        continue;
      }
      try {
        const dataUrl = await compressImageFile(file, 900);
        added.push({
          id: `scratch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: '',
        });
      } catch {
        setScratchPhotoError('Could not load one of those photos. Try another image.');
      }
    }
    if (added.length > 0) {
      onChange({ scratchPhotos: [...current, ...added] });
    }
  };

  const handleStartRecording = async () => {
    setVoiceError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recSecondsRef.current = 0;
      setRecSeconds(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setVoiceFileName('');
          onChange({
            voiceNoteDataUrl: String(reader.result),
            voiceNoteDuration: Math.max(1, recSecondsRef.current),
          });
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      recTimerRef.current = window.setInterval(() => {
        recSecondsRef.current += 1;
        setRecSeconds(recSecondsRef.current);
        if (recSecondsRef.current >= 45) {
          handleStopRecording();
        }
      }, 1000);
    } catch {
      setVoiceError('Microphone access was declined. You can upload an audio file or skip this step.');
    }
  };

  const handleStopRecording = () => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleVoiceFile = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setVoiceError('');
    const file = files[0];
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|m4a|ogg|aac|flac|webm|opus)$/i.test(file.name);
    if (!isAudio) {
      setVoiceError('Please choose an audio file (MP3, WAV, M4A, OGG, AAC, FLAC, or WebM).');
      if (voiceInputRef.current) voiceInputRef.current.value = '';
      return;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setIsPlayingVoice(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      const saveWithDuration = (dur: number) => {
        setVoiceFileName(file.name);
        onChange({
          voiceNoteDataUrl: dataUrl,
          voiceNoteDuration: Number.isFinite(dur) && dur > 0 ? Math.round(dur) : 0,
        });
      };
      const probe = new Audio();
      let settled = false;
      const finish = (dur: number) => {
        if (settled) return;
        settled = true;
        saveWithDuration(dur);
      };
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => finish(probe.duration);
      probe.onerror = () => finish(0);
      probe.src = dataUrl;
      window.setTimeout(() => finish(0), 1800);
    };
    reader.onerror = () => {
      setVoiceError('Could not read that audio file. Please try another one.');
    };
    reader.readAsDataURL(file);
    if (voiceInputRef.current) voiceInputRef.current.value = '';
  };

  const handlePlayVoice = () => {
    if (!draft.voiceNoteDataUrl) return;
    if (isPlayingVoice && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPlayingVoice(false);
      return;
    }
    if (musicPreviewRef.current) {
      musicPreviewRef.current.pause();
      setIsPlayingMusic(false);
    }
    const audio = new Audio(draft.voiceNoteDataUrl);
    previewAudioRef.current = audio;
    audio.onended = () => setIsPlayingVoice(false);
    audio.play().catch(() => {
      setIsPlayingVoice(false);
      setVoiceError('Could not play this audio file in the browser.');
    });
    setIsPlayingVoice(true);
  };

  const handleNext = () => {
    if (!canNext) return;
    if (step === 4 && customReason.trim()) {
      const next = addCustomBoundedItem(draft.reasons, customReason, 6);
      if (next.length !== draft.reasons.length) {
        onChange({ reasons: next });
      }
      setCustomReason('');
    } else if (step === 6 && customPromise.trim()) {
      const next = addCustomBoundedItem(draft.promises, customPromise, 6);
      if (next.length !== draft.promises.length) {
        onChange({ promises: next });
      }
      setCustomPromise('');
    }
    if (step < 7) {
      onStepChange(step + 1);
    } else {
      onFinish();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      onStepChange(step - 1);
    }
  };

  const handlePinChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, draft.pinLength);
    onChange({ pin: clean });
  };

  return (
    <div
      className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[minmax(360px,42%)_1fr]"
      style={{
        ['--vibe-bg' as string]: theme.bg,
        ['--vibe-bg-soft' as string]: theme.bgSoft,
        ['--vibe-border' as string]: theme.border,
        ['--vibe-accent' as string]: theme.accent,
        ['--vibe-accent-dark' as string]: theme.accentDark,
        ['--vibe-accent-soft' as string]: theme.accentSoft,
        ['--vibe-heart' as string]: theme.heart,
      }}
    >
      {/* Left blush story panel */}
      <aside
        className="relative flex flex-col justify-between p-7 sm:p-10 lg:p-12 overflow-hidden transition-colors duration-500 lg:sticky lg:top-0 lg:h-screen"
        style={{ backgroundColor: theme.bg }}
      >
        {/* Top brand tag + floating envelope */}
        <div className="flex items-start justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 pt-2">
            <span
              className="w-8 h-8 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0"
              style={{ color: theme.accent }}
            >
              <Heart className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <span className="text-sm font-bold tracking-tight text-[#2c131d] whitespace-nowrap">
              {RELATIONS.find((r) => r.id === draft.relation)?.label ?? 'For someone special'}
            </span>
          </div>
          <div className="hidden sm:block -mt-1 -mr-1">
            <EnvelopeFloatArt accentColor={theme.heart} />
          </div>
        </div>

        {/* Step Counter & Headline */}
        <div className="my-6 lg:my-0 relative z-10">
          <div className="flex items-baseline gap-2 mb-4">
            <span
              className="font-display font-bold leading-none tabular-nums tracking-tight"
              style={{ color: theme.accent, fontSize: 'clamp(3.6rem, 6vw, 5.2rem)' }}
            >
              {currentMeta.num}
            </span>
            <span className="text-sm font-semibold text-[#6c4d59] tabular-nums">/ {displayTotal}</span>
          </div>
          <h1
            className="font-display font-bold text-[#2c131d] leading-[1.08] tracking-tight text-balance max-w-md"
            style={{ fontSize: 'clamp(1.9rem, 2.9vw, 2.65rem)' }}
          >
            {currentMeta.title}
          </h1>
          {currentMeta.subtitle && (
            <p className="mt-4 text-[15px] leading-relaxed text-[#5c3e4a] max-w-md">
              {isLockStep ? `Only ${herDisplay} can open it, with this PIN.` : currentMeta.subtitle}
            </p>
          )}
        </div>

        {/* Soft rising hearts across mid-lower empty blush area */}
        <div className="relative h-24 hidden lg:block pointer-events-none" aria-hidden="true">
          {[
            { left: '10%', top: '38%', size: 'w-5 h-5', dur: '6.8s', delay: '0s' },
            { left: '24%', top: '65%', size: 'w-4 h-4', dur: '7.6s', delay: '1.3s' },
            { left: '54%', top: '52%', size: 'w-3.5 h-3.5', dur: '6.1s', delay: '2.4s' },
            { left: '66%', top: '76%', size: 'w-3.5 h-3.5', dur: '8s', delay: '0.8s' },
            { left: '72%', top: '42%', size: 'w-4 h-4', dur: '7.2s', delay: '3.1s' },
          ].map((h, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              fill={theme.heart}
              className={`${h.size} absolute opacity-75 anim-rise-soft`}
              style={{
                left: h.left,
                top: h.top,
                ['--dur' as string]: h.dur,
                ['--delay' as string]: h.delay,
              }}
            >
              <path d="M12 21s-7-4.4-9.3-8.6C.8 9.1 2.7 5.5 6.4 5.5c2 0 3.6 1 5.6 3 2-2 3.6-3 5.6-3 3.7 0 5.6 3.6 3.7 6.9C19 16.6 12 21 12 21Z" />
            </svg>
          ))}
        </div>

        {/* Step index list */}
        <ol className="hidden lg:block border-t border-[#e5c5d2]/70 divide-y divide-[#e5c5d2]/60 text-[13.5px]">
          {sidebarSteps.map((s, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <li key={s.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (num <= step || canProceedStep(1, draft)) {
                      onStepChange(num);
                    }
                  }}
                  className={`w-full flex items-center gap-4 py-2.5 text-left transition-colors ${
                    active
                      ? 'font-bold text-[#2c131d]'
                      : done
                      ? 'font-medium text-[#5f3f4c] hover:text-[#2c131d]'
                      : 'text-[#876773]'
                  }`}
                >
                  <span
                    className="text-xs font-bold tabular-nums w-6"
                    style={{ color: active ? theme.accent : undefined }}
                  >
                    {s.num}
                  </span>
                  <span>{s.short}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Compact mobile progress strip */}
        <div className="flex lg:hidden items-center gap-1.5 mt-4" aria-hidden="true">
          {sidebarSteps.map((s, idx) => (
            <span
              key={s.num}
              className="h-1.5 flex-1 rounded-full transition-all"
              style={{
                backgroundColor: idx + 1 <= step ? theme.accent : 'rgba(184, 25, 74, 0.16)',
              }}
            />
          ))}
        </div>
      </aside>

      {/* Right crisp white form workspace */}
      <main className="flex flex-col min-h-[calc(100vh-220px)] lg:min-h-screen bg-white">
        <div className="flex-1 w-full max-w-[600px] mx-auto px-6 sm:px-10 py-10 lg:py-16 anim-fade-up" key={step}>
          {/* STEP 1: NAMES */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="folder-field">
                <label htmlFor="her-name" className="folder-tab">
                  Her name
                </label>
                <input
                  id="her-name"
                  type="text"
                  value={draft.herName}
                  onChange={(e) => onChange({ herName: e.target.value })}
                  placeholder="e.g. Ananya"
                  className="folder-input"
                  autoComplete="off"
                />
              </div>

              <div className="folder-field">
                <label htmlFor="your-name" className="folder-tab">
                  Your name
                </label>
                <input
                  id="your-name"
                  type="text"
                  value={draft.yourName}
                  onChange={(e) => onChange({ yourName: e.target.value })}
                  placeholder="e.g. Rohan"
                  className="folder-input"
                  autoComplete="off"
                />
              </div>

              <div className="folder-field">
                <label htmlFor="first-line" className="folder-tab">
                  {draft.relation === 'bestie' ? 'The first thing they read' : 'The first thing she reads'}
                </label>
                <input
                  id="first-line"
                  type="text"
                  value={draft.firstLine}
                  onChange={(e) => onChange({ firstLine: e.target.value })}
                  placeholder={relationCopy.firstLineSuggestions[0]}
                  className="folder-input"
                />
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {relationCopy.firstLineSuggestions.map((line) => {
                    const selected = draft.firstLine === line;
                    return (
                      <button
                        key={line}
                        type="button"
                        onClick={() => onChange({ firstLine: line })}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed text-left text-xs font-semibold transition-all cursor-pointer"
                        style={{
                          borderColor: selected ? theme.accent : theme.border,
                          backgroundColor: selected ? theme.bg : '#ffffff',
                          color: selected ? theme.accent : '#5c3e4a',
                        }}
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{line}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: YOU TWO */}
          {step === 2 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-bold text-[#2c131d] mb-3">Pick the occasion</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {OCCASIONS.map((occ) => {
                    const active = draft.occasion === occ.id;
                    return (
                      <button
                        key={occ.id}
                        type="button"
                        onClick={() => onChange({ occasion: occ.id })}
                        className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all cursor-pointer min-h-[92px]"
                        style={{
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.bgSoft : '#ffffff',
                          color: active ? '#2c131d' : '#6c4d59',
                          boxShadow: active ? `0 0 0 1px ${theme.accent}` : 'none',
                        }}
                      >
                        <OccasionIcon id={occ.id} className="w-5 h-5" />
                        <span className={`text-xs ${active ? 'font-bold' : 'font-semibold'}`}>
                          {occ.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2c131d] mb-3">
                  And what is {herDisplay} to you?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {RELATIONS.map((rel) => {
                    const active = draft.relation === rel.id;
                    return (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => onChange({ relation: rel.id })}
                        className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all cursor-pointer min-h-[92px]"
                        style={{
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.bgSoft : '#ffffff',
                          color: active ? '#2c131d' : '#6c4d59',
                          boxShadow: active ? `0 0 0 1px ${theme.accent}` : 'none',
                        }}
                      >
                        <RelationIcon id={rel.id} className="w-5 h-5" />
                        <span className={`text-xs ${active ? 'font-bold' : 'font-semibold'}`}>
                          {rel.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2c131d] mb-3">
                  And how are you two together?{' '}
                  <span className="font-normal text-[#876773]">— this sets the colours.</span>
                </p>
                <div className="space-y-2.5">
                  {VIBES.map((vibe) => {
                    const active = draft.vibe === vibe.id;
                    return (
                      <button
                        key={vibe.id}
                        type="button"
                        onClick={() => onChange({ vibe: vibe.id })}
                        className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer"
                        style={{
                          borderColor: active ? vibe.accent : theme.border,
                          backgroundColor: active ? vibe.bg : '#ffffff',
                        }}
                      >
                        <span
                          className="w-10 h-10 rounded-xl bg-white border flex items-center justify-center shrink-0"
                          style={{ borderColor: active ? vibe.border : '#eee', color: '#2c131d' }}
                        >
                          <VibeIcon id={vibe.id} className="w-5 h-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-[#2c131d]">{vibe.label}</span>
                          <span className="block text-xs text-[#6c4d59]">{vibe.subtitle}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2c131d] mb-3">
                  When did you two get together?{' '}
                  <span className="font-normal text-[#876773]">
                    — optional. We’ll count every day for her.
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    aria-label="Month you got together"
                    value={draft.startMonth}
                    onChange={(e) => onChange({ startMonth: e.target.value })}
                    className="px-4 py-3 rounded-xl border bg-white text-sm text-[#2c131d] focus:outline-none cursor-pointer"
                    style={{ borderColor: theme.border }}
                  >
                    <option value="">Month</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Year you got together"
                    value={draft.startYear}
                    onChange={(e) => onChange({ startYear: e.target.value })}
                    className="px-4 py-3 rounded-xl border bg-white text-sm text-[#2c131d] focus:outline-none cursor-pointer"
                    style={{ borderColor: theme.border }}
                  >
                    <option value="">Year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PHOTOS — SEPARATE BOOK PHOTOS & SCRATCH-OFF GALLERY PHOTOS */}
          {step === 3 && (
            <div className="space-y-8">
              {/* Section 1: Opening Storybook Photos */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#2c131d]">
                      1 · Scrapbook book photos{' '}
                      <span className="tabular-nums" style={{ color: theme.accent }}>
                        ({draft.photos.length} added)
                      </span>
                    </p>
                    <p className="text-xs text-[#876773] mt-0.5">
                      Shown inside the gingham opening storybook when she pulls each page.
                    </p>
                  </div>
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handlePhotoFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="flex flex-col items-center justify-center gap-2 p-7 sm:p-8 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors hover:bg-[#fdf8fa]"
                  style={{ borderColor: theme.border, backgroundColor: theme.bgSoft }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => handlePhotoFiles(e.target.files)}
                  />
                  <Camera className="w-6 h-6 text-[#2c131d]" strokeWidth={1.8} />
                  <p className="font-display font-semibold text-base text-[#2c131d]">
                    Tap to add storybook photos — or drop them here
                  </p>
                  <p className="text-xs font-medium text-[#8a6a76]">
                    JPG or PNG · unlimited · we shrink them for you
                  </p>
                </div>

                {photoError && (
                  <p className="text-xs font-semibold text-[#b8194a]" role="alert">
                    {photoError}
                  </p>
                )}

                {draft.photos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {draft.photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl border bg-white p-3 space-y-2.5"
                        style={{ borderColor: theme.border }}
                      >
                        <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#f8eff2]">
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption || `Uploaded storybook memory ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Remove storybook photo ${idx + 1}`}
                            onClick={() =>
                              onChange({
                                photos: draft.photos.filter((p) => p.id !== photo.id),
                              })
                            }
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-[#2c131d] shadow flex items-center justify-center cursor-pointer hover:bg-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Add a short caption..."
                          value={photo.caption}
                          onChange={(e) =>
                            onChange({
                              photos: draft.photos.map((p) =>
                                p.id === photo.id ? { ...p, caption: e.target.value } : p
                              ),
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border focus:outline-none"
                          style={{ borderColor: theme.border }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {draft.photos.length === 0 && (
                  <p className="text-xs text-[#876773] text-center">
                    Skip if you want — the storybook will use warm illustrated keepsake scenes.
                  </p>
                )}
              </div>

              <hr style={{ borderColor: theme.border }} className="opacity-70" />

              {/* Section 2: Scratch-Off Gallery Photos */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#2c131d]">
                      2 · Scratch-off gallery photos{' '}
                      <span className="tabular-nums" style={{ color: theme.accent }}>
                        ({(draft.scratchPhotos ?? []).length} added)
                      </span>
                    </p>
                    <p className="text-xs text-[#876773] mt-0.5">
                      Separate photos hidden behind the gold dust sheet in The Gallery (and used in the puzzle room).
                    </p>
                  </div>
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleScratchPhotoFiles(e.dataTransfer.files);
                  }}
                  onClick={() => scratchFileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      scratchFileInputRef.current?.click();
                    }
                  }}
                  className="flex flex-col items-center justify-center gap-2 p-7 sm:p-8 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors hover:bg-[#fdf8fa]"
                  style={{ borderColor: theme.border, backgroundColor: theme.bgSoft }}
                >
                  <input
                    ref={scratchFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => handleScratchPhotoFiles(e.target.files)}
                  />
                  <Camera className="w-6 h-6 text-[#2c131d]" strokeWidth={1.8} />
                  <p className="font-display font-semibold text-base text-[#2c131d]">
                    Tap to add scratch-off photos — or drop them here
                  </p>
                  <p className="text-xs font-medium text-[#8a6a76]">
                    JPG or PNG · unlimited · keeps Book & Gallery photos completely separate
                  </p>
                </div>

                {scratchPhotoError && (
                  <p className="text-xs font-semibold text-[#b8194a]" role="alert">
                    {scratchPhotoError}
                  </p>
                )}

                {(draft.scratchPhotos ?? []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(draft.scratchPhotos ?? []).map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl border bg-white p-3 space-y-2.5"
                        style={{ borderColor: theme.border }}
                      >
                        <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#f8eff2]">
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption || `Uploaded scratch-off photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`Remove scratch-off photo ${idx + 1}`}
                            onClick={() =>
                              onChange({
                                scratchPhotos: (draft.scratchPhotos ?? []).filter(
                                  (p) => p.id !== photo.id
                                ),
                              })
                            }
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-[#2c131d] shadow flex items-center justify-center cursor-pointer hover:bg-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Add a short caption..."
                          value={photo.caption}
                          onChange={(e) =>
                            onChange({
                              scratchPhotos: (draft.scratchPhotos ?? []).map((p) =>
                                p.id === photo.id ? { ...p, caption: e.target.value } : p
                              ),
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border focus:outline-none"
                          style={{ borderColor: theme.border }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {(draft.scratchPhotos ?? []).length === 0 && (
                  <p className="text-xs text-[#876773] text-center">
                    Leave empty to show a separate set of illustrated keepsake scenes in the gallery.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: YOUR WORDS */}
          {step === 4 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-bold text-[#2c131d] mb-3">
                  {draft.relation === 'bestie' ? '1 · Things I appreciate about you ' : '1 · What you love about her '}
                  <span className="tabular-nums" style={{ color: theme.accent }}>
                    ({draft.reasons.length} / 6)
                  </span>{' '}
                  <span className="font-normal text-[#876773]">
                    {draft.relation === 'bestie'
                      ? '— tap up to 6. Each one goes in its own envelope to open one by one.'
                      : '— tap up to 6. Each one goes in its own envelope; she opens them one by one.'}
                  </span>
                </p>

                {draft.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {draft.reasons.map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
                        style={{ backgroundColor: theme.accent }}
                      >
                        <span>{r}</span>
                        <button
                          type="button"
                          aria-label={`Remove "${r}"`}
                          onClick={() =>
                            onChange({ reasons: draft.reasons.filter((item) => item !== r) })
                          }
                          className="opacity-85 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                  {relationCopy.reasonsDefaults.map((item) => {
                    const selected = draft.reasons.includes(item);
                    const disabled = !selected && draft.reasons.length >= 6;
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          onChange({ reasons: toggleBoundedItem(draft.reasons, item, 6) })
                        }
                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        style={{
                          borderColor: selected ? theme.accent : theme.border,
                          backgroundColor: selected ? theme.bg : '#ffffff',
                          color: selected ? theme.accent : '#5c3e4a',
                        }}
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write your own…"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const next = addCustomBoundedItem(draft.reasons, customReason, 6);
                        if (next !== draft.reasons) {
                          onChange({ reasons: next });
                          setCustomReason('');
                        }
                      }
                    }}
                    className="flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none"
                    style={{ borderColor: theme.border }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = addCustomBoundedItem(draft.reasons, customReason, 6);
                      if (next !== draft.reasons) {
                        onChange({ reasons: next });
                        setCustomReason('');
                      }
                    }}
                    className="btn-berry px-6 py-3 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="folder-field">
                <label htmlFor="love-letter" className="folder-tab max-w-full truncate">
                  {draft.relation === 'bestie'
                    ? '2 · Your note — it arrives sealed, so they break the wax to read it.'
                    : '2 · Your love letter — it arrives sealed, so she has to break the wax to read it.'}
                </label>
                <textarea
                  id="love-letter"
                  rows={6}
                  value={draft.letter}
                  onChange={(e) => onChange({ letter: e.target.value })}
                  placeholder={relationCopy.letterPlaceholder}
                  className="folder-input resize-y min-h-[148px]"
                />
                <div className="mt-1.5 text-right text-xs font-semibold text-[#876773] tabular-nums">
                  {draft.letter.length} characters · unlimited
                </div>
              </div>

              <div>
                <p className="text-[11px] font-extrabold tracking-wider uppercase text-[#4a2b36] mb-3">
                  The wax seal she breaks
                </p>
                <div className="grid grid-cols-5 gap-2.5">
                  {SEALS.map((seal) => {
                    const active = draft.seal === seal.id;
                    return (
                      <button
                        key={seal.id}
                        type="button"
                        aria-label={seal.label}
                        onClick={() => onChange({ seal: seal.id })}
                        className="h-14 rounded-2xl border flex items-center justify-center transition-all cursor-pointer"
                        style={{
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.bgSoft : '#ffffff',
                          color: active ? theme.accent : '#5c3e4a',
                          boxShadow: active ? `0 0 0 1px ${theme.accent}` : 'none',
                        }}
                      >
                        <SealIcon id={seal.id} className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-extrabold tracking-wider uppercase text-[#4a2b36] mb-3">
                  A sticker for the letter
                </p>
                <div className="grid grid-cols-5 gap-2.5">
                  {STICKERS.map((sticker) => {
                    const active = draft.sticker === sticker.id;
                    return (
                      <button
                        key={sticker.id}
                        type="button"
                        aria-label={sticker.label}
                        onClick={() => onChange({ sticker: sticker.id })}
                        className="h-14 rounded-2xl border flex items-center justify-center text-2xl transition-all cursor-pointer"
                        style={{
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.bgSoft : '#ffffff',
                          boxShadow: active ? `0 0 0 1px ${theme.accent}` : 'none',
                        }}
                      >
                        <span aria-hidden="true">{sticker.glyph}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: VOICE */}
          {step === 5 && (
            <div className="space-y-4">
              <div
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border bg-white"
                style={{ borderColor: theme.border }}
              >
                <input
                  ref={voiceInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm,.opus"
                  onChange={(e) => handleVoiceFile(e.target.files)}
                  className="hidden"
                  aria-label="Upload an audio file for the voice note"
                />

                <div className="flex flex-wrap items-center gap-3">
                  {!isRecording && !draft.voiceNoteDataUrl && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleStartRecording}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-white cursor-pointer transition-transform active:scale-95"
                        style={{
                          background: `linear-gradient(180deg, #f0467a 0%, ${theme.accent} 100%)`,
                        }}
                      >
                        <Mic className="w-4 h-4" />
                        <span>Record</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => voiceInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-3 rounded-full border text-sm font-bold bg-white hover:bg-[#fdf5f8] cursor-pointer transition-transform active:scale-95"
                        style={{ borderColor: theme.border, color: theme.accent }}
                      >
                        <Upload className="w-4 h-4" />
                        <span>Upload audio</span>
                      </button>
                    </div>
                  )}

                  {isRecording && (
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-white bg-[#2c131d] cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop</span>
                    </button>
                  )}

                  {!isRecording && draft.voiceNoteDataUrl && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePlayVoice}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-white cursor-pointer"
                        style={{ backgroundColor: theme.accent }}
                      >
                        {isPlayingVoice ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                        <span>{isPlayingVoice ? 'Stop' : 'Play'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => voiceInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-bold bg-white hover:bg-[#fdf5f8] cursor-pointer"
                        style={{ borderColor: theme.border, color: theme.accent }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Change file</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete voice note"
                        onClick={() => {
                          if (previewAudioRef.current) previewAudioRef.current.pause();
                          setIsPlayingVoice(false);
                          setVoiceFileName('');
                          setVoiceError('');
                          if (voiceInputRef.current) voiceInputRef.current.value = '';
                          onChange({ voiceNoteDataUrl: null, voiceNoteDuration: 0 });
                        }}
                        className="p-2.5 rounded-full border text-[#6c4d59] hover:text-[#b8194a] cursor-pointer"
                        style={{ borderColor: theme.border }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Decorative minimalist waveform bars */}
                  <div className="flex items-center gap-1 h-7" aria-hidden="true">
                    {[10, 18, 12, 22, 14, 24, 15, 11, 16].map((h, i) => (
                      <span
                        key={i}
                        className="w-1 rounded-full transition-all"
                        style={{
                          height: isRecording ? `${Math.max(6, (h + ((recSeconds * 7 + i * 5) % 14)))}px` : `${Math.round(h * 0.45)}px`,
                          backgroundColor: isRecording || draft.voiceNoteDataUrl ? theme.accent : '#ecd0db',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <span className="text-xs font-bold text-[#6c4d59] tabular-nums">
                  {isRecording
                    ? `${formatDuration(recSeconds)} / 0:45`
                    : draft.voiceNoteDataUrl
                    ? (draft.voiceNoteDuration > 0 ? formatDuration(draft.voiceNoteDuration) : 'Ready')
                    : 'or upload audio'}
                </span>
              </div>

              {voiceFileName && draft.voiceNoteDataUrl && (
                <p className="text-xs font-semibold text-center text-[#6c4d59] truncate px-2">
                  Selected file: {voiceFileName}
                </p>
              )}

              <p className="text-xs text-center text-[#8a6a76]">
                Record a voice note (up to 45s) or upload any audio file from your computer — delete or replace anytime.
              </p>

              {voiceError && (
                <p className="text-xs font-semibold text-center text-[#b8194a]" role="alert">
                  {voiceError}
                </p>
              )}

              {/* Background music picker (optional) */}
              <div
                className="mt-6 rounded-2xl border bg-white p-4 sm:p-5 space-y-3"
                style={{ borderColor: theme.border }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: theme.bgSoft, color: theme.accent }}
                      aria-hidden="true"
                    >
                      <Music className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 text-left">
                      <p className="text-sm font-bold text-[#2c131d]">
                        Background music (optional)
                      </p>
                      <p className="text-xs text-[#876773] truncate">
                        {draft.customMusicDataUrl
                          ? draft.customMusicName || 'Custom song selected'
                          : 'Using the built-in soft piano melody'}
                      </p>
                    </div>
                  </div>

                  <input
                    ref={musicInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg"
                    onChange={(e) => handleMusicFile(e.target.files)}
                    className="hidden"
                    aria-label="Upload custom background music"
                  />

                  <div className="flex items-center gap-2 shrink-0">
                    {draft.customMusicDataUrl && (
                      <>
                        <button
                          type="button"
                          onClick={handleToggleMusicPreview}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
                          style={{ backgroundColor: theme.accent }}
                        >
                          {isPlayingMusic ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          <span>{isPlayingMusic ? 'Stop' : 'Play'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveMusic}
                          aria-label="Reset to default background music"
                          className="p-2 rounded-full border text-[#6c4d59] hover:text-[#b8194a] cursor-pointer"
                          style={{ borderColor: theme.border }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => musicInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-bold text-[#4a2b36] hover:bg-[#fdf5f8] cursor-pointer"
                      style={{ borderColor: theme.border }}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{draft.customMusicDataUrl ? 'Change' : 'Choose song'}</span>
                    </button>
                  </div>
                </div>

                <p className="text-[11.5px] text-[#8a6a76]">
                  MP3, WAV, M4A, or OGG up to 4.5 MB. It loops softly through the whole gift and saves inside the downloaded HTML file.
                </p>

                {musicError && (
                  <p className="text-xs font-semibold text-[#b8194a]" role="alert">
                    {musicError}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STEP 6: PROMISES */}
          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-[#2c131d]">
                Your promises{' '}
                <span className="tabular-nums" style={{ color: theme.accent }}>
                  ({draft.promises.length} / 6)
                </span>{' '}
                <span className="font-normal text-[#876773]">
                  — pick up to 6, or write your own.
                </span>
              </p>

              {draft.promises.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draft.promises.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
                      style={{ backgroundColor: theme.accent }}
                    >
                      <span>{p}</span>
                      <button
                        type="button"
                        aria-label={`Remove "${p}"`}
                        onClick={() =>
                          onChange({ promises: draft.promises.filter((item) => item !== p) })
                        }
                        className="opacity-85 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {relationCopy.promisesDefaults.map((item) => {
                  const selected = draft.promises.includes(item);
                  const disabled = !selected && draft.promises.length >= 6;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onChange({ promises: toggleBoundedItem(draft.promises, item, 6) })
                      }
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      style={{
                        borderColor: selected ? theme.accent : theme.border,
                        backgroundColor: selected ? theme.bg : '#ffffff',
                        color: selected ? theme.accent : '#5c3e4a',
                      }}
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Write your own promise…"
                  value={customPromise}
                  onChange={(e) => setCustomPromise(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const next = addCustomBoundedItem(draft.promises, customPromise, 6);
                      if (next !== draft.promises) {
                        onChange({ promises: next });
                        setCustomPromise('');
                      }
                    }
                  }}
                  className="flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none"
                  style={{ borderColor: theme.border }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const next = addCustomBoundedItem(draft.promises, customPromise, 6);
                    if (next !== draft.promises) {
                      onChange({ promises: next });
                      setCustomPromise('');
                    }
                  }}
                  className="btn-berry px-6 py-3 rounded-xl text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: LOCK PIN */}
          {step === 7 && (
            <div className="space-y-6">
              <div className="folder-field">
                <span className="folder-tab">Gift PIN</span>
                <div
                  className="rounded-tr-2xl rounded-br-2xl rounded-bl-2xl border bg-white p-5 space-y-5"
                  style={{ borderColor: theme.border }}
                >
                  <div className="inline-flex rounded-xl border overflow-hidden" style={{ borderColor: theme.border }}>
                    {([4, 6] as const).map((len) => {
                      const active = draft.pinLength === len;
                      return (
                        <button
                          key={len}
                          type="button"
                          onClick={() =>
                            onChange({
                              pinLength: len,
                              pin: draft.pin.slice(0, len),
                            })
                          }
                          className="px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: active ? theme.accent : '#ffffff',
                            color: active ? '#ffffff' : '#5c3e4a',
                          }}
                        >
                          {len} digits
                        </button>
                      );
                    })}
                  </div>

                  {/* Interactive PIN boxes backed by accessible input */}
                  <div
                    className="relative flex items-center justify-center gap-2.5 sm:gap-3 cursor-text"
                    onClick={() => pinInputRef.current?.focus()}
                  >
                    <input
                      ref={pinInputRef}
                      type="text"
                      inputMode="numeric"
                      aria-label={`Choose a ${draft.pinLength}-digit PIN`}
                      value={draft.pin}
                      onChange={(e) => handlePinChange(e.target.value)}
                      maxLength={draft.pinLength}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-text"
                    />
                    {Array.from({ length: draft.pinLength }).map((_, idx) => {
                      const ch = draft.pin[idx] ?? '';
                      const isCurrent = idx === draft.pin.length;
                      return (
                        <div
                          key={idx}
                          className="w-12 h-14 sm:w-14 sm:h-16 rounded-2xl border-2 flex items-center justify-center font-display text-2xl font-bold text-[#2c131d] transition-all"
                          style={{
                            borderColor: ch || isCurrent ? theme.accent : theme.border,
                            backgroundColor: ch ? theme.bgSoft : '#ffffff',
                          }}
                        >
                          {ch ? (showPin ? ch : '•') : ''}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowPin((s) => !s)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold text-[#2c131d] cursor-pointer"
                      style={{ borderColor: theme.border }}
                    >
                      {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPin ? 'Hide' : 'Show'}</span>
                    </button>
                    <span className="text-xs text-[#876773]">
                      {draft.pinLength === 4
                        ? 'Easy to remember. Want more security? Pick 6.'
                        : 'Extra private. Only share it with her.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="folder-field">
                <label htmlFor="pin-hint" className="folder-tab">
                  Hint for {herDisplay} <span className="font-normal opacity-75">optional</span>
                </label>
                <input
                  id="pin-hint"
                  type="text"
                  value={draft.pinHint}
                  onChange={(e) => onChange({ pinHint: e.target.value })}
                  placeholder="e.g. the day we first met"
                  className="folder-input"
                />
              </div>

              <div
                className="flex items-start gap-3 px-4 py-3.5 rounded-2xl text-xs font-medium text-[#5c3e4a]"
                style={{ backgroundColor: theme.bg }}
              >
                <Lock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.accent }} />
                <span>
                  {herDisplay} will type this PIN to open the gift. You will see it again with your link.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sticky bottom navigation footer */}
        <footer className="sticky bottom-0 bg-white/95 backdrop-blur-sm border-t border-[#f0dce4] px-6 sm:px-10 py-4">
          <div className="max-w-[780px] mx-auto flex items-center justify-between gap-4">
            <div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#e7cbd6] text-sm font-bold text-[#2c131d] bg-white hover:bg-[#fdf5f8] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={!canNext}
              onClick={handleNext}
              className="btn-berry inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl text-[15px] font-bold cursor-pointer whitespace-nowrap"
            >
              <span>
                {step === 1
                  ? 'Start building'
                  : step === 6
                  ? 'See how it looks'
                  : step === 7
                  ? 'See the preview'
                  : 'Next'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
