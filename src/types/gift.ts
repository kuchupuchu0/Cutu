export type OccasionId =
  | 'just'
  | 'love'
  | 'anniversary'
  | 'birthday'
  | 'newyear'
  | 'valentine'
  | 'gfday';

export type RelationId =
  | 'gf'
  | 'loml'
  | 'ld'
  | 'bestie'
  | 'fiancee'
  | 'partner';

export type VibeId = 'soft' | 'silly' | 'butterflies' | 'rideordie';

export type SealId = 'heart' | 'kiss' | 'rose' | 'fire' | 'infinity';

export type StickerId = 'love' | 'kiss' | 'teary' | 'eyes' | 'bear';

export type AppView = 'wizard' | 'ready' | 'pin' | 'reveal' | 'museum';

export interface PhotoItem {
  id: string;
  dataUrl: string;
  caption: string;
  isSample?: boolean;
}

export interface GiftDraft {
  herName: string;
  yourName: string;
  firstLine: string;
  occasion: OccasionId;
  relation: RelationId;
  vibe: VibeId;
  startMonth: string;
  startYear: string;
  photos: PhotoItem[];
  scratchPhotos: PhotoItem[];
  reasons: string[];
  letter: string;
  seal: SealId;
  sticker: StickerId;
  voiceNoteDataUrl: string | null;
  voiceNoteDuration: number;
  customMusicDataUrl: string | null;
  customMusicName: string;
  promises: string[];
  pinLength: 4 | 6;
  pin: string;
  pinHint: string;
}

export interface VibeTheme {
  id: VibeId;
  label: string;
  subtitle: string;
  bg: string;
  bgSoft: string;
  border: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  heart: string;
  stageFrom: string;
  stageMid: string;
  stageTo: string;
  petalColors: string[];
}

export interface RoomMeta {
  id: string;
  label: string;
  number: string;
}
