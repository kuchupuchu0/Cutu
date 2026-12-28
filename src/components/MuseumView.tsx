import { useEffect } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { ASSETS, MUSEUM_ROOMS } from '../constants/giftOptions';
import type { GiftDraft } from '../types/gift';
import {
  ArrowRoom,
  DoorRoom,
  GalleryRoom,
  GiftIntroRoom,
} from './rooms/IntroRooms';
import { SewingRoom } from './rooms/SewingRoom';
import {
  FinaleRoom,
  FlowerRoom,
  LetterRoom,
  PostRoom,
  PromisesRoom,
} from './rooms/ClosingRooms';

interface MuseumViewProps {
  draft: GiftDraft;
  isEmbedded?: boolean;
  roomIndex: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onRoomChange: (idx: number) => void;
  onBackToReveal: () => void;
  onBackToEdit: () => void;
}

export function MuseumView({
  draft,
  isEmbedded = false,
  roomIndex,
  soundOn,
  onToggleSound,
  onRoomChange,
  onBackToReveal,
  onBackToEdit,
}: MuseumViewProps) {
  useEffect(() => {
    [
      ASSETS.bouquetSticker,
      ASSETS.cornerRose,
      ASSETS.bloomPeony,
      ASSETS.bloomRose,
      ASSETS.bloomCosmos,
      ASSETS.flowerGardenWide,
      ASSETS.flowerGardenTall,
    ].forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [roomIndex]);

  const next = () => {
    if (roomIndex < MUSEUM_ROOMS.length - 1) {
      onRoomChange(roomIndex + 1);
    }
  };

  const prev = () => {
    if (roomIndex > 0) {
      onRoomChange(roomIndex - 1);
    } else {
      onBackToReveal();
    }
  };

  const roomMeta = MUSEUM_ROOMS[roomIndex] ?? MUSEUM_ROOMS[0];

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip" data-room={roomMeta.id}>
      {/* Floating chrome matching reference */}
      <header className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-3.5 sm:px-7 py-2.5 sm:py-3.5 pointer-events-none">
        <button
          type="button"
          onClick={prev}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/95 text-[#2b1021] text-xs font-bold shadow-[0_4px_14px_rgba(40,12,24,0.12)] hover:scale-105 transition-transform cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#241322]/90 text-white text-[10px] font-bold tracking-[0.14em] uppercase shadow-sm">
          <span className="tabular-nums">{roomMeta.number}</span>
          <span className="opacity-50">/</span>
          <span className="tabular-nums">10</span>
          <span className="hidden sm:inline opacity-60 mx-1">·</span>
          <span className="hidden sm:inline">{roomMeta.label}</span>
        </div>

        <button
          type="button"
          aria-label="Toggle sound"
          onClick={onToggleSound}
          className="pointer-events-auto w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 text-[#2b1021] shadow-[0_4px_14px_rgba(40,12,24,0.12)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
        </button>
      </header>

      {/* Active room */}
      <div key={roomMeta.id} className="relative z-10 w-full min-h-[100dvh] anim-room-in">
        {roomIndex === 0 && <GiftIntroRoom draft={draft} onNext={next} />}
        {roomIndex === 1 && <ArrowRoom draft={draft} onNext={next} />}
        {roomIndex === 2 && <DoorRoom draft={draft} onNext={next} />}
        {roomIndex === 3 && <GalleryRoom draft={draft} onNext={next} />}
        {roomIndex === 4 && <SewingRoom draft={draft} onNext={next} />}
        {roomIndex === 5 && <PostRoom draft={draft} onNext={next} />}
        {roomIndex === 6 && <LetterRoom draft={draft} onNext={next} />}
        {roomIndex === 7 && <PromisesRoom draft={draft} onNext={next} />}
        {roomIndex === 8 && <FlowerRoom draft={draft} onNext={next} />}
        {roomIndex === 9 && (
          <FinaleRoom
            draft={draft}
            isEmbedded={isEmbedded}
            onReplay={() => onRoomChange(0)}
            onEdit={onBackToEdit}
          />
        )}
      </div>
    </div>
  );
}
