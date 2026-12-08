import { MOMENTS_IMAGES, MOMENTS_LEVELS, UNLOCK_ALL_MOMENTS } from '../data/momentsData';

export interface MomentsProgress {
  unlocked: number;
  stars: number[];
}

export interface GridCell {
  type: number;
}

const STORAGE_KEY = 'moments-progress';

export function loadMomentsProgress(): MomentsProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Number(parsed?.unlocked) || 1),
        stars: Array.isArray(parsed?.stars) ? parsed.stars.map((s: unknown) => Number(s) || 0) : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { unlocked: 1, stars: [] };
}

export function saveMomentsProgress(prog: MomentsProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // ignore storage errors
  }
}

export function momentPhotoForLevel(progress: MomentsProgress, levelIndex: number): string | null {
  if (!UNLOCK_ALL_MOMENTS && !(Number(progress.stars[levelIndex]) > 0)) return null;
  return MOMENTS_IMAGES[levelIndex] ?? null;
}

export function allMomentsComplete(progress: MomentsProgress): boolean {
  return MOMENTS_LEVELS.every((_, index) => Number(progress.stars[index]) > 0);
}

export function findMatches(grid: (GridCell | null)[][]): Set<string> {
  const n = grid.length;
  const matched = new Set<string>();

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; ) {
      let k = c;
      const a = grid[r][c];
      while (k < n && grid[r][k] && a && grid[r][k]!.type === a.type) k++;
      if (k - c >= 3) {
        for (let x = c; x < k; x++) matched.add(`${r},${x}`);
      }
      c = k || c + 1;
    }
  }

  for (let c = 0; c < n; c++) {
    for (let r = 0; r < n; ) {
      let k = r;
      const a = grid[r][c];
      while (k < n && grid[k][c] && a && grid[k][c]!.type === a.type) k++;
      if (k - r >= 3) {
        for (let y = r; y < k; y++) matched.add(`${y},${c}`);
      }
      r = k || r + 1;
    }
  }

  return matched;
}

export function findHint(grid: (GridCell | null)[][]): [[number, number], [number, number]] | null {
  const n = grid.length;
  const clone = grid.map((row) => row.slice());

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
      ] as const) {
        const r2 = r + dr;
        const c2 = c + dc;
        if (r2 >= n || c2 >= n) continue;
        const tmp = clone[r][c];
        clone[r][c] = clone[r2][c2];
        clone[r2][c2] = tmp;
        const ok = findMatches(clone).size > 0;
        clone[r2][c2] = clone[r][c];
        clone[r][c] = tmp;
        if (ok) {
          return [
            [r, c],
            [r2, c2],
          ];
        }
      }
    }
  }
  return null;
}

export function calculateMatchGain(matchCount: number, combo: number): number {
  return (
    matchCount * 10 +
    (matchCount > 3 ? (matchCount - 3) * 10 : 0) +
    (combo > 1 ? (combo - 1) * 20 : 0)
  );
}

export function calculateStars(win: boolean, movesLeft: number, maxMoves: number): number {
  if (!win) return 0;
  const ratio = maxMoves > 0 ? movesLeft / maxMoves : 0;
  return ratio >= 0.4 ? 3 : ratio >= 0.2 ? 2 : 1;
}
