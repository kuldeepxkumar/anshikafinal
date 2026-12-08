export interface SongTrack {
  title: string;
  src: string;
}

export type DoorId = 'story' | 'dreams' | 'moments' | 'forever';

export interface DoorDefinition {
  id: DoorId;
  name: string;
  symbol: string;
  color: string;
  desc: string;
  image: string;
}

export const UNIVERSE_CONFIG = {
  // Relationship start date (local time) — the timer counts from this moment.
  start: '2026-03-16T00:00:00',

  // The letter inside the envelope.
  letter:
    'From the very first moment, you turned ordinary days into little miracles. Every laugh, every quiet glance, every late-night talk is a star I keep in the sky of my heart. Thank you for being my safe place, my favourite person, and my forever adventure.',

  // Love quotes shown by the ❝ button.
  quotes: [
    "In every dream, in every thought, in every beat of my heart… it's always you.",
    'You are my today and all of my tomorrows.',
    'Wherever you are is my favourite place to be.',
    'Of all the stars in my universe, you shine the brightest.',
    "I'd choose you, in a hundred lifetimes, in a hundred worlds.",
  ],

  // Custom songs can be added here; falls back to SOFT_SONGS when empty.
  songs: [] as SongTrack[],
};

export const UNIVERSE_ASSETS = {
  skyIntro: '/assets/images/universe/sky-intro.webp',
  heroTree: '/assets/images/universe/hero-tree.webp',
  envelope: '/assets/images/universe/envelope.webp',
  doorsBg: '/assets/images/universe/doors-bg.webp',
  storyLibraryRoom: '/assets/images/universe/story-library-room.png',
  foreverGarden: '/assets/images/forever/garden-scene.png',
  foreverTemple: '/assets/images/forever/temple-scene.jpg',
};

export const DOORS: DoorDefinition[] = [
  {
    id: 'story',
    name: 'Our Story',
    symbol: '♥',
    color: 'var(--gold)',
    desc: 'Our words. Our melodies. Our shared little library.',
    image: '/assets/images/universe/door-story.webp',
  },
  {
    id: 'dreams',
    name: 'Our Little Library',
    symbol: '❀',
    color: 'var(--rose)',
    desc: 'Our 3D photo album & favourite songs.',
    image: '/assets/images/universe/door-dreams.webp',
  },
  {
    id: 'moments',
    name: 'Our Moments',
    symbol: '☾',
    color: 'var(--sky)',
    desc: 'Words, memories, and melodies we share.',
    image: '/assets/images/universe/door-moments.webp',
  },
  {
    id: 'forever',
    name: 'Our Forever',
    symbol: '∞',
    color: 'var(--violet)',
    desc: 'Every date has a story worth remembering.',
    image: '/assets/images/universe/door-forever.webp',
  },
];

// Built-in soft instrumental music (used when you have not added your own songs).
export const SOFT_SONGS: SongTrack[] = [
  { title: 'Moonlight ♡', src: '/assets/audio/moonlight.mp3' },
  { title: 'Little Stars ♡', src: '/assets/audio/little-stars.mp3' },
];
