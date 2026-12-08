export type StoryKind = 'letter' | 'song';
export type StoryStatus = 'published' | 'draft';

export interface StoryEntry {
  id: string;
  kind: StoryKind;
  title: string;
  contributor: string;
  content: string;
  artist: string;
  artwork_url: string;
  listening_url: string;
  status: StoryStatus;
  created_at: string;
}

export interface StoryDraftInput {
  id?: string;
  kind: StoryKind;
  title: string;
  contributor: string;
  content: string;
  artist: string;
  artwork_url: string;
  listening_url: string;
  status: StoryStatus;
}

const STORAGE_KEY_PREFIX = 'our-story-library:';

export function paginateLetter(text: string, wordsPerPage = 180): string[] {
  const words = text.match(/\S+\s*/g) ?? [];
  if (!words.length) return [''];
  const pages: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerPage) {
    pages.push(words.slice(i, i + wordsPerPage).join(''));
  }
  return pages;
}

export function clampPage(page: number, total: number): number {
  return Math.max(0, Math.min(Math.max(0, total - 1), Math.trunc(page) || 0));
}

export function validateStoryInput(input: StoryDraftInput): string | null {
  const title = input.title.trim();
  const contributor = input.contributor.trim();
  if (!title) return 'Give this memory a title.';
  if (title.length > 200) return 'Title is too long.';
  if (!contributor) return 'Add your name.';
  if (contributor.length > 100) return 'Name is too long.';
  if (input.artwork_url && !/^https:\/\//.test(input.artwork_url)) {
    return 'Artwork must use HTTPS.';
  }
  if (
    input.listening_url &&
    !/^https:\/\/(open\.spotify\.com\/track\/|www\.youtube\.com\/watch\?v=|youtu\.be\/)/.test(
      input.listening_url
    )
  ) {
    return 'Use a Spotify track or YouTube video link.';
  }
  return null;
}

export function emptyStoryDraft(kind: StoryKind): StoryDraftInput {
  return {
    kind,
    title: '',
    contributor: '',
    content: '',
    artist: '',
    artwork_url: '',
    listening_url: '',
    status: 'published',
  };
}

const STARTER_SONGS: StoryEntry[] = [
  {
    id: 'starter-song-1',
    kind: 'song',
    title: 'Perfect',
    contributor: 'Us',
    artist: 'Ed Sheeran',
    content: 'A slow dance under soft lights — the kind of melody that feels like home.',
    artwork_url: '',
    listening_url: 'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
    status: 'published',
    created_at: '2026-03-16T20:00:00.000Z',
  },
  {
    id: 'starter-song-2',
    kind: 'song',
    title: 'Lover',
    contributor: 'Us',
    artist: 'Taylor Swift',
    content: 'For every quiet Sunday morning and every small promise we keep.',
    artwork_url: '',
    listening_url: 'https://www.youtube.com/watch?v=-BjZmE2gtdo',
    status: 'published',
    created_at: '2026-03-17T21:15:00.000Z',
  },
];

function keyForLibrary(passphrase: string): string {
  return STORAGE_KEY_PREFIX + passphrase.trim().toLowerCase();
}

export function loadStoryEntries(passphrase: string): StoryEntry[] {
  try {
    const raw = localStorage.getItem(keyForLibrary(passphrase));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [...STARTER_SONGS];
}

export function saveStoryEntries(passphrase: string, entries: StoryEntry[]): void {
  try {
    localStorage.setItem(keyForLibrary(passphrase), JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}

export function upsertStoryEntry(passphrase: string, input: StoryDraftInput): StoryEntry[] {
  const entries = loadStoryEntries(passphrase);
  const now = new Date().toISOString();
  let updated: StoryEntry[];
  if (input.id) {
    updated = entries.map((e) =>
      e.id === input.id
        ? {
            ...e,
            ...input,
            id: e.id,
            title: input.title.trim(),
            contributor: input.contributor.trim(),
          }
        : e
    );
  } else {
    const created: StoryEntry = {
      ...input,
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: input.title.trim(),
      contributor: input.contributor.trim(),
      created_at: now,
    };
    updated = [created, ...entries];
  }
  saveStoryEntries(passphrase, updated);
  return updated;
}

export function deleteStoryEntry(passphrase: string, id: string): StoryEntry[] {
  const entries = loadStoryEntries(passphrase).filter((e) => e.id !== id);
  saveStoryEntries(passphrase, entries);
  return entries;
}
