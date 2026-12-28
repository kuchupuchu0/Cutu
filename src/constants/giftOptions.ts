import type {
  GiftDraft,
  OccasionId,
  RelationId,
  RoomMeta,
  SealId,
  StickerId,
  VibeId,
  VibeTheme,
} from '../types/gift';

export const ASSETS = {
  coupleSitting: 'src/assets/images/couple_sitting_1798209203160.jpg',
  driedRoses: 'src/assets/images/dried_roses_corner_1798209204824.jpg',
  botanicalRose: 'src/assets/images/botanical_rose_sprig_1798209205024.jpg',
  memorySunset: 'src/assets/images/memory_sunset_1798209205169.jpg',
  memoryPicnic: 'src/assets/images/memory_picnic_1798209205800.jpg',
  bouquet: 'src/assets/images/watercolor_bouquet_1798209202778.png',
  giftBox: 'src/assets/images/gift_box_watercolor_1798217829274.png',
  bloomPeony: 'src/assets/images/bloom_peony_blush_1798217828047.png',
  bloomRose: 'src/assets/images/bloom_rose_coral_1798217829299.png',
  bloomCosmos: 'src/assets/images/bloom_cosmos_ivory_1798217829590.png',
  heartPadlock: 'src/assets/images/heart_padlock_gold_1798217830638.png',
  roseCarpet: 'src/assets/images/rose_carpet_curtain_1798279800832.jpg',
  sewingEmbroidery: 'src/assets/images/sewing_couple_embroidery_1798279802573.jpg',
  sewingBestie: 'src/assets/images/sewing_bestie_embroidery_1798294124915.jpg',
  sewingLd: 'src/assets/images/sewing_ld_embroidery_1798294124814.jpg',
  bouquetSticker: 'src/assets/images/bouquet_lush_sticker_alpha.png',
  cornerRose: 'src/assets/images/botanical_corner_rose_alpha.png',
  foyerWall: 'src/assets/images/foyer_plaster_wall_1798279803344.jpg',
  flowerGardenWide: 'src/assets/images/flower_garden_wide_1798446170174.jpg',
  flowerGardenTall: 'src/assets/images/flower_garden_tall_1798446171990.jpg',
} as const;

export const FIRST_LINE_SUGGESTIONS = [
  'I was thinking about you.',
  'You are my favourite person.',
  'Still you. Always you.',
  'I made you something.',
  'Every day, it is you.',
];

export const OCCASIONS: {
  id: OccasionId;
  label: string;
  revealHeadline: string;
  doorBadge: string;
  finaleLine: string;
  question: string;
}[] = [
  {
    id: 'just',
    label: 'Just because',
    revealHeadline: 'Just because it’s you.',
    doorBadge: 'No reason. Just you.',
    finaleLine: 'Made with zero occasion, just all of me.',
    question: 'Will you stay my favourite person?',
  },
  {
    id: 'love',
    label: 'I love you',
    revealHeadline: 'Every quiet reason I love you.',
    doorBadge: 'For the one I love.',
    finaleLine: 'I still fall a little more every day.',
    question: 'Can I keep loving you like this?',
  },
  {
    id: 'anniversary',
    label: 'Our anniversary',
    revealHeadline: 'Happy anniversary, my love.',
    doorBadge: 'Another chapter of us.',
    finaleLine: 'Every year with you is my favourite one.',
    question: 'Ready for a hundred more with me?',
  },
  {
    id: 'birthday',
    label: 'Her birthday',
    revealHeadline: 'Happy birthday, gorgeous.',
    doorBadge: 'Today belongs to you.',
    finaleLine: 'So grateful you exist in the same lifetime as me.',
    question: 'May I celebrate every birthday beside you?',
  },
  {
    id: 'newyear',
    label: 'New Year',
    revealHeadline: 'Happy New Year, you.',
    doorBadge: 'Here’s to a new year.',
    finaleLine: 'Really glad I get to start another year with you.',
    question: 'Ready to make this year our best one yet?',
  },
  {
    id: 'valentine',
    label: 'Valentine’s',
    revealHeadline: 'Be my Valentine, always.',
    doorBadge: 'Hearts on my sleeve.',
    finaleLine: 'You’re my easiest yes in every lifetime.',
    question: 'Will you be my Valentine forever?',
  },
  {
    id: 'gfday',
    label: 'Girlfriend’s Day',
    revealHeadline: 'Happy Girlfriend’s Day, you.',
    doorBadge: 'Only for my girl.',
    finaleLine: 'Still can’t believe I get to call you mine.',
    question: 'Still glad you picked me?',
  },
];

export const RELATIONS: { id: RelationId; label: string; phrase: string }[] = [
  { id: 'gf', label: 'My girlfriend', phrase: 'my girlfriend' },
  { id: 'loml', label: 'Love of my life', phrase: 'the love of my life' },
  { id: 'ld', label: 'Long distance', phrase: 'worth every mile' },
  { id: 'bestie', label: 'Best friend too', phrase: 'my best friend too' },
  { id: 'fiancee', label: 'My fiancée', phrase: 'my fiancée' },
  { id: 'partner', label: 'My partner', phrase: 'my partner' },
];

export const VIBES: VibeTheme[] = [
  {
    id: 'soft',
    label: 'Soft & quiet',
    subtitle: 'Long hugs and late-night talks',
    bg: '#fceef3',
    bgSoft: '#fdf5f8',
    border: '#edd0db',
    accent: '#b8194a',
    accentDark: '#881136',
    accentSoft: '#f9d8e4',
    heart: '#f48fb1',
    stageFrom: '#5e1a44',
    stageMid: '#3a0d2a',
    stageTo: '#1e0516',
    petalColors: ['#f8a5c2', '#f78fb3', '#e6678d', '#fccde2', '#d6416c', '#ffd6e7'],
  },
  {
    id: 'silly',
    label: 'Silly & loud',
    subtitle: 'Inside jokes nobody else gets',
    bg: '#fff1e8',
    bgSoft: '#fff8f3',
    border: '#f2d3be',
    accent: '#c8422b',
    accentDark: '#962e1d',
    accentSoft: '#fbdcd1',
    heart: '#f59272',
    stageFrom: '#61251b',
    stageMid: '#3e140e',
    stageTo: '#220906',
    petalColors: ['#ffb094', '#ff8b73', '#f56e57', '#ffd3c4', '#e0533c', '#ffe1b5'],
  },
  {
    id: 'butterflies',
    label: 'Still butterflies',
    subtitle: 'You still make me nervous',
    bg: '#f4eefc',
    bgSoft: '#faf7fe',
    border: '#ded0f0',
    accent: '#8a2370',
    accentDark: '#631750',
    accentSoft: '#f0d7ea',
    heart: '#df85c6',
    stageFrom: '#4d194d',
    stageMid: '#2e0d31',
    stageTo: '#18051a',
    petalColors: ['#e7a3d9', '#f5a9d0', '#c77dff', '#f9d5ec', '#b53f8b', '#e0c3fc'],
  },
  {
    id: 'rideordie',
    label: 'Ride or die',
    subtitle: 'One call and I am already there',
    bg: '#eef4f1',
    bgSoft: '#f6faf8',
    border: '#cadad2',
    accent: '#9b1c3e',
    accentDark: '#70122b',
    accentSoft: '#f2d5de',
    heart: '#d97a96',
    stageFrom: '#1f3630',
    stageMid: '#132420',
    stageTo: '#091411',
    petalColors: ['#f3a6b8', '#e8829d', '#f7c8d3', '#d45071', '#f9dfe5', '#a9d0c1'],
  },
];

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const YEARS: string[] = Array.from({ length: 52 }, (_, i) => String(2026 - i));

export const REASON_SUGGESTIONS = [
  'You make ordinary days feel like something',
  'The way you laugh at your own jokes',
  'You always know when something is off',
  'You feel like home',
  'You never make me earn your kindness',
  'The way you look at me when I am not looking',
  'You are the best part of my day',
  'You make me want to be better',
];

export const PROMISE_SUGGESTIONS = [
  'Never go to bed angry',
  'Say the hard thing, gently',
  'Always share the last bite',
  'Hold your hand in every crowd',
  'Choose you again, every ordinary morning',
  'Answer the phone at 3am, always',
  'Pick you first. Every time.',
];

export const SEALS: { id: SealId; label: string }[] = [
  { id: 'heart', label: 'Seal heart' },
  { id: 'kiss', label: 'Seal kiss' },
  { id: 'rose', label: 'Seal rose' },
  { id: 'fire', label: 'Seal fire' },
  { id: 'infinity', label: 'Seal infinity' },
];

export const STICKERS: { id: StickerId; label: string; glyph: string }[] = [
  { id: 'love', label: 'Sticker love', glyph: '🥰' },
  { id: 'kiss', label: 'Sticker kiss', glyph: '😘' },
  { id: 'teary', label: 'Sticker teary', glyph: '🥺' },
  { id: 'eyes', label: 'Sticker eyes', glyph: '😍' },
  { id: 'bear', label: 'Sticker bear', glyph: '🧸' },
];

export const WIZARD_STEPS = [
  {
    num: '01',
    short: 'Names',
    title: 'Make The Best GIFT She Will Remember Forever',
    subtitle: '',
  },
  {
    num: '02',
    short: 'You two',
    title: 'What is this for?',
    subtitle: 'Any day works. This just sets the words she opens it with.',
  },
  {
    num: '03',
    short: 'Photos',
    title: 'Add your favourite photos.',
    subtitle:
      'Add separate photos for your opening storybook and the scratch-off gallery room — add as many as you like, with captions.',
  },
  {
    num: '04',
    short: 'Your words',
    title: 'Now the part only you can write.',
    subtitle: 'Two things: a few reasons, and the letter.',
  },
  {
    num: '05',
    short: 'Voice & Music',
    title: 'Say it out loud.',
    subtitle:
      'Optional — record a voice note for inside the envelope, or pick your own background song for the museum.',
  },
  {
    num: '06',
    short: 'Promises',
    title: 'The things you’ll keep doing.',
    subtitle: 'She ticks each one near the end of the walk, then it seals.',
  },
  {
    num: '07',
    short: 'Lock',
    title: 'Lock your gift',
    subtitle: 'Only she can open it, with this PIN.',
  },
] as const;

export const MUSEUM_ROOMS: RoomMeta[] = [
  { id: 'gift', label: 'The gift', number: '01' },
  { id: 'arrow', label: 'The arrow', number: '02' },
  { id: 'door', label: 'The door', number: '03' },
  { id: 'gallery', label: 'The gallery', number: '04' },
  { id: 'sewing', label: 'The sewing room', number: '05' },
  { id: 'post', label: 'The post room', number: '06' },
  { id: 'letter', label: 'The letter', number: '07' },
  { id: 'promises', label: 'The promises', number: '08' },
  { id: 'flowers', label: 'The flower room', number: '09' },
  { id: 'keep', label: 'Something to keep', number: '10' },
];

export const DEFAULT_SAMPLE_PHOTOS = [
  {
    id: 'sample-sunset',
    dataUrl: ASSETS.memorySunset,
    caption: 'Late-night talks & warm fairy lights',
    isSample: true,
  },
  {
    id: 'sample-picnic',
    dataUrl: ASSETS.memoryPicnic,
    caption: 'Strawberries under spring blossoms',
    isSample: true,
  },
  {
    id: 'sample-bouquet',
    dataUrl: ASSETS.bouquet,
    caption: 'Little moments worth keeping',
    isSample: true,
  },
  {
    id: 'sample-roses',
    dataUrl: ASSETS.driedRoses,
    caption: 'Quiet afternoons & good playlists',
    isSample: true,
  },
];

export const DEFAULT_SCRATCH_PHOTOS = [
  {
    id: 'scratch-couple',
    dataUrl: ASSETS.coupleSitting,
    caption: 'Quiet moments that stay warm',
    isSample: true,
  },
  {
    id: 'scratch-peony',
    dataUrl: ASSETS.bloomPeony,
    caption: 'Soft blooms & late laughter',
    isSample: true,
  },
  {
    id: 'scratch-rose-sprig',
    dataUrl: ASSETS.botanicalRose,
    caption: 'A favourite memory pressed in time',
    isSample: true,
  },
  {
    id: 'scratch-coral-rose',
    dataUrl: ASSETS.bloomRose,
    caption: 'Held close behind the dust sheet',
    isSample: true,
  },
];

export const INITIAL_DRAFT: GiftDraft = {
  herName: '',
  yourName: '',
  firstLine: 'I was thinking about you.',
  occasion: 'just',
  relation: 'gf',
  vibe: 'soft',
  startMonth: '',
  startYear: '',
  photos: [],
  scratchPhotos: [],
  reasons: [],
  letter: '',
  seal: 'heart',
  sticker: 'love',
  voiceNoteDataUrl: null,
  voiceNoteDuration: 0,
  customMusicDataUrl: null,
  customMusicName: '',
  promises: [],
  pinLength: 4,
  pin: '',
  pinHint: '',
};

export const DEMO_DRAFT: GiftDraft = {
  herName: 'Ananya',
  yourName: 'Rohan',
  firstLine: 'I was thinking about you.',
  occasion: 'just',
  relation: 'gf',
  vibe: 'soft',
  startMonth: 'February',
  startYear: '2024',
  photos: [],
  scratchPhotos: [],
  reasons: [
    'You make ordinary days feel like something',
    'The way you laugh at your own jokes',
    'You always know when something is off',
    'You feel like home',
    'The way you look at me when I am not looking',
    'You are the best part of my day',
  ],
  letter:
    'Every day with you feels like coming home. I love how you laugh at your own jokes and make ordinary evenings unforgettable. Always yours, Rohan.',
  seal: 'heart',
  sticker: 'love',
  voiceNoteDataUrl: null,
  voiceNoteDuration: 0,
  customMusicDataUrl: null,
  customMusicName: '',
  promises: [
    'Never go to bed angry',
    'Always share the last bite',
    'Hold your hand in every crowd',
    'Answer the phone at 3am, always',
    'Say the hard thing, gently',
    'Choose you again, every ordinary morning',
  ],
  pinLength: 4,
  pin: '1402',
  pinHint: 'Valentine’s Day',
};

export function getVibeTheme(id: VibeId): VibeTheme {
  return VIBES.find((v) => v.id === id) ?? VIBES[0];
}

export function getOccasionMeta(id: OccasionId) {
  return OCCASIONS.find((o) => o.id === id) ?? OCCASIONS[0];
}

export function getRelationMeta(id: RelationId) {
  return RELATIONS.find((r) => r.id === id) ?? RELATIONS[0];
}

export interface RelationCopy {
  introSubtitle: string;
  notepadLine1Part1: string;
  notepadHighlight1: string;
  notepadLine1Part2: string;
  notepadHighlight2: string;
  notepadLine2Part1: string;
  notepadHighlight3: string;
  notepadLine2Part2: string;
  notepadHighlight4: string;
  bookCoverSub: string;
  bookLeftTitle: string;
  bookLeftSub: string;
  treeBandSub: string;
  treeTitleLine1: string;
  treeTitleLine2: string;
  treeFooterSub: string;
  sewingImage: string;
  sewingAlt: string;
  sewingTag: string;
  postTitle: string;
  reasonsDefaults: string[];
  promisesDefaults: string[];
  firstLineSuggestions: string[];
  letterPlaceholder: string;
  letterDefault: (yourName: string) => string;
}

/**
 * Returns natural, human-sounding copy & matching thread embroidery art tailored
 * to who the gift is for (Best Friend, Long Distance, or Romantic Partner)
 * and the chosen occasion (including New Year!).
 */
export function getRelationCopy(relation: RelationId, occasion: OccasionId): RelationCopy {
  const isBirthday = occasion === 'birthday';
  const isAnniversary = occasion === 'anniversary';
  const isNewYear = occasion === 'newyear';

  if (relation === 'bestie') {
    const title1 = isNewYear ? 'Happy' : isBirthday ? 'Happy' : isAnniversary ? 'Bestie' : 'Bestie';
    const title2 = isNewYear ? 'New Year' : isBirthday ? 'Birthday' : isAnniversary ? 'Versary' : 'Always';
    return {
      introSubtitle: 'Just a small thing for my favourite human.',
      notepadLine1Part1: 'With your ',
      notepadHighlight1: 'chaos',
      notepadLine1Part2: ', life is way more ',
      notepadHighlight2: 'fun',
      notepadLine2Part1: 'With your ',
      notepadHighlight3: 'trust',
      notepadLine2Part2: ', I always feel ',
      notepadHighlight4: 'backed',
      bookCoverSub: 'the chaotic bits',
      bookLeftTitle: 'Bestie energy',
      bookLeftSub: 'pull the berry',
      treeBandSub: isNewYear
        ? 'here’s to another year of chaos with you'
        : 'to the realest, funniest friend I have',
      treeTitleLine1: title1,
      treeTitleLine2: title2,
      treeFooterSub: isNewYear
        ? 'more laughs, same crazy duo'
        : 'and every random plan with you',
      sewingImage: ASSETS.sewingBestie,
      sewingAlt: 'Crimson cotton thread embroidery of two laughing best friends',
      sewingTag: 'partners in crime',
      postTitle: 'Notes for u',
      reasonsDefaults: [
        'You hype me up like it’s your full-time job',
        'All the dumb jokes nobody else gets',
        'You actually listen when I need to vent',
        'Life is genuinely less boring with you around',
        'Always down for random late-night food runs',
        'Honest when I need it, loyal no matter what',
      ],
      promisesDefaults: [
        'Never leave you on read during drama',
        'Split the bill and the last fry fairly',
        'Pick up the phone whenever you spiral',
        'Take 40 photos until one actually slaps',
        'Always show up for your big days',
        'Keep being your zero-judgment safe space',
      ],
      firstLineSuggestions: [
        'Glad you’re stuck with me.',
        'Thanks for always having my back.',
        'Best duo, no debate.',
        'I made you something random.',
        'Here’s to our chaotic friendship.',
      ],
      letterPlaceholder:
        'Seriously don’t know how I’d handle half the stuff in life without calling you first. Thanks for the laughs, the honesty, and always sticking around.',
      letterDefault: (yourName) =>
        `Seriously don’t know how I’d handle half the stuff in life without texting you first. Thanks for every dumb laugh, every honest talk, and for always sticking around no matter what. Lucky to have a friend like you. Always cheering for you, ${yourName}.`,
    };
  }

  if (relation === 'ld') {
    const title1 = isNewYear ? 'Happy' : isBirthday ? 'Happy' : isAnniversary ? 'Happy' : 'Worth';
    const title2 = isNewYear ? 'New Year' : isBirthday ? 'Birthday' : isAnniversary ? 'Anniversary' : 'Every Mile';
    return {
      introSubtitle: 'Miles apart, still my favourite part of the day.',
      notepadLine1Part1: 'In every ',
      notepadHighlight1: 'call',
      notepadLine1Part2: ', you feel right ',
      notepadHighlight2: 'here',
      notepadLine2Part1: 'Across every ',
      notepadHighlight3: 'mile',
      notepadLine2Part2: ', you’re still my ',
      notepadHighlight4: 'home',
      bookCoverSub: 'across the miles',
      bookLeftTitle: 'Worth every mile',
      bookLeftSub: 'pull the berry',
      treeBandSub: isNewYear
        ? 'new year, closer to being in the same city'
        : 'to the person I miss from miles away',
      treeTitleLine1: title1,
      treeTitleLine2: title2,
      treeFooterSub: isNewYear
        ? 'counting down till we’re together'
        : 'until the distance is finally zero',
      sewingImage: ASSETS.sewingLd,
      sewingAlt: 'Crimson cotton thread embroidery of two paper planes linked by a red heart under the moon',
      sewingTag: 'same sky, one thread',
      postTitle: 'Post for u',
      reasonsDefaults: [
        'Your goodnight calls make the distance smaller',
        'Even from far away, you still calm me down',
        'How excited I get seeing your name pop up',
        'Counting down days till the next airport hug',
        'You never let busy days push us apart',
        'Every time zone feels worth it for you',
      ],
      promisesDefaults: [
        'Never skip our late-night check-in calls',
        'Send random updates so you feel included',
        'Always book the next ticket when I can',
        'Be patient on the hard, quiet days',
        'Keep looking at the same moon for you',
        'Never let distance win over us',
      ],
      firstLineSuggestions: [
        'Missing you a little extra today.',
        'Same sky, different city.',
        'Worth every single mile.',
        'Counting down till I see you.',
        'Still my person, from afar.',
      ],
      letterPlaceholder:
        'Being far from you is never easy, yet somehow you still feel like the closest part of my day. Counting down until we don’t have to say goodbye over a screen.',
      letterDefault: (yourName) =>
        `Being far from you isn’t always easy, yet somehow you still feel like the closest part of my day. Thank you for every late-night call, every tiny update, and for making the miles feel worth it. Counting down till our next hug, ${yourName}.`,
    };
  }

  // Romantic / Partner / Crush default — natural, warm, grounded (not robotic!)
  const title1 = isNewYear ? 'Happy' : isBirthday ? 'Happy' : isAnniversary ? 'Our' : 'Always';
  const title2 = isNewYear ? 'New Year' : isBirthday ? 'Birthday' : isAnniversary ? 'Anniversary' : 'You';
  return {
    introSubtitle: isNewYear
      ? 'Stepping into a fresh year with you.'
      : 'This is how much you mean to me.',
    notepadLine1Part1: 'In your ',
    notepadHighlight1: 'smile',
    notepadLine1Part2: ', I found my ',
    notepadHighlight2: 'peace',
    notepadLine2Part1: 'In your ',
    notepadHighlight3: 'love',
    notepadLine2Part2: ', I found my ',
    notepadHighlight4: 'home',
    bookCoverSub: 'the sweet bits',
    bookLeftTitle: 'Sweet on you',
    bookLeftSub: 'pull the berry',
    treeBandSub: isNewYear
      ? 'grateful to walk into this new year with you'
      : 'to the best thing that ever happened to me',
    treeTitleLine1: title1,
    treeTitleLine2: title2,
    treeFooterSub: isNewYear
      ? 'here’s to everything waiting for us'
      : 'and every ordinary day with you',
    sewingImage: ASSETS.sewingEmbroidery,
    sewingAlt: 'Crimson cotton thread embroidery of an embracing couple',
    sewingTag: 'one thread, never cut',
    postTitle: 'Post for u',
    reasonsDefaults: [
      'You make ordinary days feel like something',
      'The way you laugh at your own jokes',
      'You always know when something is off',
      'You feel like home',
      'The way you look at me when I am not looking',
      'You are the best part of my day',
    ],
    promisesDefaults: [
      'Never go to bed angry',
      'Always share the last bite',
      'Hold your hand in every crowd',
      'Answer the phone at 3am, always',
      'Say the hard thing, gently',
      'Choose you again, every ordinary morning',
    ],
    firstLineSuggestions: FIRST_LINE_SUGGESTIONS,
    letterPlaceholder:
      'Three years in and you still make me smile without even trying. I don’t say it enough, so here it is in writing.',
    letterDefault: (yourName) =>
      `Every day with you feels lighter. Thank you for making ordinary evenings actually memorable, for laughing at dumb jokes with me, and for always being my favourite person. Always yours, ${yourName}.`,
  };
}

export function getTailoredOccasionMeta(occasionId: OccasionId, relationId: RelationId) {
  const base = getOccasionMeta(occasionId);
  if (relationId === 'bestie') {
    if (occasionId === 'love' || occasionId === 'valentine' || occasionId === 'gfday') {
      return {
        ...base,
        revealHeadline: 'Just glad you’re my bestie.',
        doorBadge: 'For my favourite human.',
        finaleLine: 'Made for the realest friend I have.',
        question: 'Stuck as besties for life?',
      };
    }
    if (occasionId === 'birthday') {
      return {
        ...base,
        revealHeadline: 'Happy birthday, legend.',
        doorBadge: 'Your day, bestie.',
        finaleLine: 'Hope this year brings you everything good.',
        question: 'Ready to make this your best year yet?',
      };
    }
    if (occasionId === 'newyear') {
      return {
        ...base,
        revealHeadline: 'Happy New Year, bestie.',
        doorBadge: 'New year, same duo.',
        finaleLine: 'So glad I’m starting another year with you in my corner.',
        question: 'Ready for another chaotic year together?',
      };
    }
    if (occasionId === 'just') {
      return {
        ...base,
        question: 'Still down to be partners in crime?',
      };
    }
  }
  if (relationId === 'ld' && occasionId === 'newyear') {
    return {
      ...base,
      revealHeadline: 'Happy New Year from afar.',
      doorBadge: 'Closer every month.',
      finaleLine: 'New year, same us — counting down the miles.',
      question: 'Promise we make this the year we close the gap?',
    };
  }
  return base;
}
