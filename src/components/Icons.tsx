import {
  Flame,
  Flower2,
  Globe,
  Handshake,
  Heart,
  Infinity as InfinityIcon,
  Mail,
  Moon,
  Shield,
  Sparkles,
  Wine,
  Zap,
  Cake,
  Gem,
} from 'lucide-react';
import type { OccasionId, RelationId, SealId, VibeId } from '../types/gift';

export function OccasionIcon({ id, className = 'w-5 h-5' }: { id: OccasionId; className?: string }) {
  switch (id) {
    case 'just':
      return <Mail className={className} strokeWidth={1.75} />;
    case 'love':
      return <Heart className={className} strokeWidth={1.75} />;
    case 'anniversary':
      return <Wine className={className} strokeWidth={1.75} />;
    case 'birthday':
      return <Cake className={className} strokeWidth={1.75} />;
    case 'valentine':
      return <Flower2 className={className} strokeWidth={1.75} />;
    case 'gfday':
      return <Heart className={className} strokeWidth={1.75} />;
    case 'newyear':
      return <Sparkles className={className} strokeWidth={1.75} />;
  }
}

export function RelationIcon({ id, className = 'w-5 h-5' }: { id: RelationId; className?: string }) {
  switch (id) {
    case 'gf':
      return <Heart className={className} strokeWidth={1.75} />;
    case 'loml':
      return <Sparkles className={className} strokeWidth={1.75} />;
    case 'ld':
      return <Globe className={className} strokeWidth={1.75} />;
    case 'bestie':
      return <Heart className={className} strokeWidth={1.75} />;
    case 'fiancee':
      return <Gem className={className} strokeWidth={1.75} />;
    case 'partner':
      return <Handshake className={className} strokeWidth={1.75} />;
  }
}

export function VibeIcon({ id, className = 'w-5 h-5' }: { id: VibeId; className?: string }) {
  switch (id) {
    case 'soft':
      return <Moon className={className} strokeWidth={1.75} />;
    case 'silly':
      return <Zap className={className} strokeWidth={1.75} />;
    case 'butterflies':
      return <Flame className={className} strokeWidth={1.75} />;
    case 'rideordie':
      return <Shield className={className} strokeWidth={1.75} />;
  }
}

export function SealIcon({ id, className = 'w-5 h-5' }: { id: SealId; className?: string }) {
  switch (id) {
    case 'heart':
      return <Heart className={className} strokeWidth={1.8} />;
    case 'kiss':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M3 12c2.5-3.2 5.2-4.2 7-2.2 1.2 1.3 2.8 1.3 4 0 1.8-2 4.5-1 7 2.2-2.6 3.6-5.7 5-9 5s-6.4-1.4-9-5Z" />
          <path d="M4.5 12.2c2.5 1 5 1 7.5 0 2.5 1 5 1 7.5 0" />
        </svg>
      );
    case 'rose':
      return <Flower2 className={className} strokeWidth={1.8} />;
    case 'fire':
      return <Flame className={className} strokeWidth={1.8} />;
    case 'infinity':
      return <InfinityIcon className={className} strokeWidth={1.8} />;
  }
}

export function EnvelopeFloatArt({ accentColor = '#f48fb1' }: { accentColor?: string }) {
  return (
    <div className="relative w-44 h-36 select-none pointer-events-none" aria-hidden="true">
      {/* Tiny drifting hearts around envelope */}
      <svg
        viewBox="0 0 24 24"
        fill="#d18aa6"
        className="w-6 h-6 absolute -top-3 left-0 opacity-85 anim-rise-soft"
        style={{ ['--dur' as string]: '6.2s', ['--delay' as string]: '0s' }}
      >
        <path d="M12 21s-7-4.4-9.3-8.6C.8 9.1 2.7 5.5 6.4 5.5c2 0 3.6 1 5.6 3 2-2 3.6-3 5.6-3 3.7 0 5.6 3.6 3.7 6.9C19 16.6 12 21 12 21Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="#e39bb5"
        className="w-4 h-4 absolute top-1 left-12 opacity-80 anim-rise-soft"
        style={{ ['--dur' as string]: '5.5s', ['--delay' as string]: '1.2s' }}
      >
        <path d="M12 21s-7-4.4-9.3-8.6C.8 9.1 2.7 5.5 6.4 5.5c2 0 3.6 1 5.6 3 2-2 3.6-3 5.6-3 3.7 0 5.6 3.6 3.7 6.9C19 16.6 12 21 12 21Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="#d98fa9"
        className="w-5 h-5 absolute top-0 right-4 opacity-80 anim-rise-soft"
        style={{ ['--dur' as string]: '7s', ['--delay' as string]: '2.1s' }}
      >
        <path d="M12 21s-7-4.4-9.3-8.6C.8 9.1 2.7 5.5 6.4 5.5c2 0 3.6 1 5.6 3 2-2 3.6-3 5.6-3 3.7 0 5.6 3.6 3.7 6.9C19 16.6 12 21 12 21Z" />
      </svg>

      {/* Tilted white envelope with heart seal */}
      <div className="absolute right-0 bottom-2 w-40 h-26 anim-envelope">
        <svg viewBox="0 0 180 120" className="w-full h-full drop-shadow-[0_12px_24px_rgba(168,15,60,0.08)]">
          <rect x="4" y="6" width="172" height="108" rx="8" fill="#ffffff" stroke="#f2dce4" strokeWidth="1.5" />
          <path d="M6 8 L90 66 L174 8" fill="none" stroke="#f0d1dc" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6 112 L68 58" fill="none" stroke="#f7e7ed" strokeWidth="1.4" />
          <path d="M174 112 L112 58" fill="none" stroke="#f7e7ed" strokeWidth="1.4" />
          <g transform="translate(90, 62)">
            <path
              d="M0 10 C-2 8 -13 1 -13 -6 C-13 -11 -9 -14 -5 -14 C-2 -14 0 -12 0 -10 C0 -12 2 -14 5 -14 C9 -14 13 -11 13 -6 C13 1 2 8 0 10Z"
              fill={accentColor}
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

export function RibbonWaveSvg() {
  return (
    <svg viewBox="0 0 360 44" className="w-full max-w-[300px] h-11 mx-auto" aria-hidden="true">
      <path
        d="M8 22 C48 2, 92 42, 134 22 C176 2, 224 42, 266 22 C302 4, 326 30, 352 22"
        fill="none"
        stroke="#f3a62e"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M8 22 C54 42, 100 4, 146 22 C192 40, 236 4, 282 22 C314 36, 332 14, 352 22"
        fill="none"
        stroke="#ef618c"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.92"
      />
      <circle cx="52" cy="14" r="7.5" fill="#f3a62e" stroke="#fff" strokeWidth="2.5" />
      <circle cx="180" cy="22" r="8" fill="#ef618c" stroke="#fff" strokeWidth="2.5" />
      <circle cx="306" cy="27" r="7.5" fill="#b8194a" stroke="#fff" strokeWidth="2.5" />
    </svg>
  );
}

export function CupidBowSvg({ pullProgress = 0 }: { pullProgress?: number }) {
  const stringX = 52 - pullProgress * 30;
  const arrowOffset = (stringX - 52) * 0.9;
  return (
    <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible">
      <defs>
        <linearGradient id="woodBow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9f6239" />
          <stop offset="50%" stopColor="#723f21" />
          <stop offset="100%" stopColor="#512a15" />
        </linearGradient>
      </defs>
      {/* Fine tension bowstring */}
      <path
        d={`M40 24 Q ${stringX} 90 40 156`}
        fill="none"
        stroke="rgba(116, 78, 56, 0.55)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Slender recurved walnut bow limbs */}
      <path
        d="M35 20 C 50 28, 86 38, 108 62 C 122 78, 122 102, 108 118 C 86 142, 50 152, 35 160"
        fill="none"
        stroke="url(#woodBow)"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      {/* Subtle wrapped leather grip */}
      <path
        d="M117 77 C 120 84, 120 96, 117 103"
        fill="none"
        stroke="#9b4c5e"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      {/* Brass bow tip nocks */}
      <circle cx="35" cy="20" r="2.6" fill="#d3a86b" />
      <circle cx="35" cy="160" r="2.6" fill="#d3a86b" />
      {/* Slender arrow with blush feather fletching & tiny gold heart tip */}
      <g transform={`translate(${arrowOffset}, 0)`}>
        <line x1="28" y1="90" x2="146" y2="90" stroke="#966541" strokeWidth="2.4" strokeLinecap="round" />
        {/* Blush feather fletching */}
        <path d="M36 90 L22 78 L42 82 L50 90 Z" fill="#ea8aa7" opacity="0.92" />
        <path d="M36 90 L22 102 L42 98 L50 90 Z" fill="#f5b2c6" opacity="0.92" />
        {/* Delicate gold heart arrowhead */}
        <path
          d="M158 90 C 151 86, 146 80, 143 84 C 141 86, 142 89, 145 90 C 142 91, 141 94, 143 96 C 146 100, 151 94, 158 90 Z"
          fill="#ecc06a"
          stroke="#c3923a"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
