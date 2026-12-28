import { useState } from 'react';
import { ArrowLeft, Check, Copy, Eye, FileDown, Loader2 } from 'lucide-react';
import {
  MUSEUM_ROOMS,
  getRelationMeta,
  getTailoredOccasionMeta,
  getVibeTheme,
} from '../constants/giftOptions';
import type { GiftDraft } from '../types/gift';
import { calculateDaysTogether, encodeGiftDraft } from '../utils/gift';
import { downloadStandaloneHtml } from '../utils/exportHtml';
import { RibbonWaveSvg } from './Icons';

interface ReadyViewProps {
  draft: GiftDraft;
  onPreview: () => void;
  onEdit: () => void;
}

export function ReadyView({ draft, onPreview, onEdit }: ReadyViewProps) {
  const theme = getVibeTheme(draft.vibe);
  const occasion = getTailoredOccasionMeta(draft.occasion, draft.relation);
  const relation = getRelationMeta(draft.relation);
  const together = calculateDaysTogether(draft.startMonth, draft.startYear);
  const [copied, setCopied] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [exportError, setExportError] = useState('');

  const herName = draft.herName.trim() || 'Her';
  const yourName = draft.yourName.trim() || 'You';
  const hasCustomPhotos = draft.photos.length > 0 || (draft.scratchPhotos?.length ?? 0) > 0;

  const summaryItems: string[] = [
    occasion.label,
    theme.label,
    ...(together ? [together.label] : []),
    `${draft.reasons.length || 6} notes`,
    `wax seal · ${draft.seal}`,
    ...(draft.letter.trim()
      ? [draft.relation === 'bestie' ? 'a sealed note' : 'a sealed love letter']
      : []),
    ...(draft.voiceNoteDataUrl ? ['a voice note'] : []),
    ...(draft.customMusicDataUrl ? ['custom music'] : []),
    `${draft.promises.length || 6} promises`,
  ];

  const handleCopyShareLink = async () => {
    try {
      const encoded = encodeGiftDraft(draft);
      const url = `${window.location.origin}${window.location.pathname}#gift=${encoded}`;
      await navigator.clipboard.writeText(url);
      window.history.replaceState(null, '', `#gift=${encoded}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const encoded = encodeGiftDraft(draft);
      window.history.replaceState(null, '', `#gift=${encoded}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleDownloadHtml = async () => {
    if (exportState === 'loading') return;
    setExportState('loading');
    setExportError('');
    try {
      await downloadStandaloneHtml(draft);
      setExportState('done');
      window.setTimeout(() => setExportState('idle'), 3000);
    } catch (err) {
      setExportState('error');
      setExportError(
        err instanceof Error ? err.message : 'Could not build the standalone HTML file right now.',
      );
    }
  };

  return (
    <div
      className="min-h-[100dvh] w-full bg-ready-stripes flex items-center justify-center p-4 sm:p-10"
      style={{
        ['--vibe-bg' as string]: theme.bg,
        ['--vibe-accent' as string]: theme.accent,
        ['--vibe-accent-dark' as string]: theme.accentDark,
        ['--vibe-border' as string]: theme.border,
      }}
    >
      <div className="w-full max-w-[540px] bg-white rounded-[28px] shadow-[0_24px_70px_rgba(88,24,48,0.12)] border border-white/80 p-7 sm:p-10 text-center anim-fade-scale">
        {/* Progress dashes */}
        <div className="flex items-center justify-center gap-2 mb-5" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === 6 ? 'w-7' : 'w-4 opacity-50'}`}
              style={{ backgroundColor: theme.accent }}
            />
          ))}
        </div>

        <p
          className="text-[11px] font-extrabold tracking-[0.14em] uppercase mb-2"
          style={{ color: theme.accent }}
        >
          Step 7 · Have a look
        </p>

        <h1 className="font-display font-bold text-4xl sm:text-[42px] text-[#2c131d] leading-tight mb-2">
          It’s{' '}
          <span
            className="inline-block px-1"
            style={{
              color: '#d97a16',
              background: 'linear-gradient(transparent 62%, #ffe4a3 62%, #ffe4a3 92%, transparent 92%)',
            }}
          >
            ready.
          </span>
        </h1>

        <p className="text-[15px] text-[#5c3e4a] max-w-sm mx-auto mb-6">
          Try it yourself first. This is exactly what {herName} will see.
        </p>

        {/* Cream preview summary card */}
        <div className="rounded-3xl bg-[#fff7ea] border border-[#f5e5cc] p-6 mb-6">
          <div className="mb-4">
            <RibbonWaveSvg />
          </div>
          <p className="font-display font-bold text-xl" style={{ color: theme.accent }}>
            For {herName}
          </p>
          <p className="text-xs font-semibold text-[#6c4d59] mt-0.5 mb-5">
            from {yourName} — {relation.phrase}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] font-semibold">
            {MUSEUM_ROOMS.map((room) => {
              const dimmed = room.id === 'gallery' && !hasCustomPhotos;
              return (
                <span
                  key={room.id}
                  className={`px-3 py-1 rounded-full bg-white border ${
                    dimmed
                      ? 'border-[#efe5d8] text-[#a69288]'
                      : 'border-[#f1e1cf] text-[#3a1f29] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}
                >
                  {room.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* Clean inline metadata summary */}
        <p className="text-xs font-medium text-[#6c4d59] leading-relaxed mb-6 px-2">
          {summaryItems.join('  ·  ')}
        </p>

        {/* Primary actions */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={onPreview}
            className="btn-berry w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl text-base font-bold cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>See What You Made</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            disabled={exportState === 'loading'}
            className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl border-2 text-sm font-bold transition-colors cursor-pointer disabled:opacity-70"
            style={{
              borderColor: theme.accent,
              backgroundColor: theme.bgSoft,
              color: theme.accent,
            }}
          >
            {exportState === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : exportState === 'done' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}
            <span>
              {exportState === 'loading'
                ? 'Building HTML gift…'
                : exportState === 'done'
                ? 'HTML file downloaded!'
                : 'Download HTML'}
            </span>
          </button>

          <p className="text-[11px] text-[#876773] leading-snug -mt-1">
            Open in Chrome or Safari to play offline (on phone, choose Open with Browser).
          </p>

          {exportError && (
            <p className="text-xs font-semibold text-[#b8194a]" role="alert">
              {exportError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-[#edd0db] text-sm font-bold text-[#4a2b36] hover:bg-[#fdf5f8] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Change something</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-[#edd0db] text-sm font-bold text-[#4a2b36] hover:bg-[#fdf5f8] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Link copied' : 'Copy share link'}</span>
            </button>
          </div>

          <p className="text-[11.5px] text-[#876773] pt-1">
            Gift PIN: <span className="font-bold tabular-nums text-[#2c131d]">{draft.pin}</span>
            {draft.pinHint ? ` · Hint: ${draft.pinHint}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
