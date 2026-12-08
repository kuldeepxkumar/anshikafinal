export interface GardenWish {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface DiaryPhoto {
  path: string;
  url: string;
}

export interface DiaryEntry {
  id: string;
  authorName: string;
  entryDate: string; // YYYY-MM-DD
  body: string;
  updatedAt: string;
  photos: DiaryPhoto[];
}

interface StoredDiaryEntry {
  id: string;
  authorName: string;
  entryDate: string;
  body: string;
  photoPaths: string[];
  updatedAt: string;
}

interface RawGardenState {
  wishes: GardenWish[];
  entries: StoredDiaryEntry[];
  photos: Record<string, string>;
}

export const GARDEN_STORAGE_KEY = 'our-forever-garden';
export const GARDEN_NAME_KEY = 'our-forever-name';
export const MAX_PHOTOS_PER_ENTRY = 2;
export const MAX_VISIBLE_TREE_WISHES = 2;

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

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function sameAuthor(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function isOwnEntry(entry: { authorName: string }, name: string): boolean {
  return name.trim() !== '' && sameAuthor(entry.authorName, name);
}

export function entriesForDate(entries: DiaryEntry[], date: string): DiaryEntry[] {
  return entries
    .filter((entry) => entry.entryDate === date)
    .sort((a, b) => a.authorName.localeCompare(b.authorName));
}

export function markedDates(entries: DiaryEntry[]): Set<string> {
  return new Set(entries.map((entry) => entry.entryDate));
}

export function upsertDiaryEntryList(entries: DiaryEntry[], next: DiaryEntry): DiaryEntry[] {
  return entries.some((e) => e.id === next.id)
    ? entries.map((e) => (e.id === next.id ? next : e))
    : [...entries, next];
}

export function latestWishes(wishes: GardenWish[], limit = MAX_VISIBLE_TREE_WISHES): GardenWish[] {
  return wishes.slice(Math.max(0, wishes.length - limit));
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toIsoDate(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function todayIso(now = new Date()): string {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function parseIsoDate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y: y || 2000, m: m || 1, d: d || 1 };
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const { y, m, d } = parseIsoDate(iso);
  const dt = new Date(y, m - 1, d + deltaDays);
  return toIsoDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function buildMonthGrid(y: number, m: number): (number | null)[] {
  const firstDay = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells: (number | null)[] = Array.from({ length: firstDay }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

export function formatLongDate(iso: string): string {
  const { y, m, d } = parseIsoDate(iso);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatWishDate(isoTimestamp: string): string {
  try {
    return new Date(isoTimestamp).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function readRawGarden(): RawGardenState {
  try {
    const raw = window.localStorage.getItem(GARDEN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        wishes: Array.isArray(parsed.wishes) ? parsed.wishes : [],
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        photos: parsed.photos && typeof parsed.photos === 'object' ? parsed.photos : {},
      };
    }
  } catch {
    // ignore storage read error
  }
  return { wishes: [], entries: [], photos: {} };
}

function writeRawGarden(state: RawGardenState): void {
  window.localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(state));
}

function makeId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function hydrateEntry(raw: RawGardenState, entry: StoredDiaryEntry): DiaryEntry {
  return {
    id: entry.id,
    authorName: entry.authorName,
    entryDate: entry.entryDate,
    body: entry.body,
    updatedAt: entry.updatedAt,
    photos: entry.photoPaths.flatMap((path) => {
      const url = raw.photos[path];
      return url ? [{ path, url }] : [];
    }),
  };
}

export const foreverGardenStore = {
  load(): { wishes: GardenWish[]; entries: DiaryEntry[] } {
    const raw = readRawGarden();
    return {
      wishes: raw.wishes,
      entries: raw.entries.map((entry) => hydrateEntry(raw, entry)),
    };
  },

  addWish(authorName: string, body: string): GardenWish {
    const raw = readRawGarden();
    const wish: GardenWish = {
      id: makeId(),
      authorName,
      body,
      createdAt: new Date().toISOString(),
    };
    writeRawGarden({ ...raw, wishes: [...raw.wishes, wish] });
    return wish;
  },

  saveEntry(input: {
    authorName: string;
    entryDate: string;
    body: string;
    photoPaths: string[];
  }): DiaryEntry {
    const raw = readRawGarden();
    const existing = raw.entries.find(
      (s) => s.entryDate === input.entryDate && sameAuthor(s.authorName, input.authorName)
    );
    const saved: StoredDiaryEntry = {
      id: existing?.id ?? makeId(),
      authorName: existing?.authorName ?? input.authorName,
      entryDate: input.entryDate,
      body: input.body,
      photoPaths: input.photoPaths,
      updatedAt: new Date().toISOString(),
    };
    const nextEntries = existing
      ? raw.entries.map((s) => (s.id === saved.id ? saved : s))
      : [...raw.entries, saved];
    const nextRaw = { ...raw, entries: nextEntries };
    writeRawGarden(nextRaw);
    return hydrateEntry(nextRaw, saved);
  },

  async uploadPhoto(file: Blob): Promise<DiaryPhoto> {
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Photo failed'));
      reader.readAsDataURL(file);
    });
    const raw = readRawGarden();
    const path = makeId();
    writeRawGarden({ ...raw, photos: { ...raw.photos, [path]: url } });
    return { path, url };
  },
};

export async function downscalePhoto(file: File, maxDimension = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('This browser cannot prepare photos');
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Photo failed'))), 'image/jpeg', 0.85)
  );
}
