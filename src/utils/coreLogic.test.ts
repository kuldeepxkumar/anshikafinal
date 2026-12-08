import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTimeElapsed, computeTotalDays } from './timeDiff';
import { findMatches, findHint, calculateMatchGain, calculateStars } from './match3';
import { paginateLetter, clampPage, validateStoryInput } from './storyStore';
import {
  buildMonthGrid,
  shiftIsoDate,
  entriesForDate,
  markedDates,
  latestWishes,
  type DiaryEntry,
  type GardenWish,
} from './foreverStore';

test('computeTimeElapsed calculates calendar years, months, days, and time accurately', () => {
  const start = new Date('2026-03-16T00:00:00');
  const now = new Date('2027-05-18T03:04:05');
  const res = computeTimeElapsed(start, now);
  assert.equal(res.Years, 1);
  assert.equal(res.Months, 2);
  assert.equal(res.Days, 2);
  assert.equal(res.Hours, 3);
  assert.equal(res.Minutes, 4);
  assert.equal(res.Seconds, 5);
  assert.equal(computeTotalDays(start, now), 428);
});

test('computeTimeElapsed clamps future start dates to zero', () => {
  const start = new Date('2030-01-01T00:00:00');
  const now = new Date('2026-06-01T00:00:00');
  const res = computeTimeElapsed(start, now);
  assert.deepEqual(res, { Years: 0, Months: 0, Days: 0, Hours: 0, Minutes: 0, Seconds: 0 });
  assert.equal(computeTotalDays(start, now), 0);
});

test('match3 findMatches detects horizontal and vertical runs of 3+', () => {
  const grid = [
    [{ type: 0 }, { type: 0 }, { type: 0 }, { type: 1 }],
    [{ type: 2 }, { type: 1 }, { type: 3 }, { type: 1 }],
    [{ type: 3 }, { type: 2 }, { type: 0 }, { type: 1 }],
    [{ type: 1 }, { type: 3 }, { type: 2 }, { type: 0 }],
  ];
  const matches = findMatches(grid);
  assert.equal(matches.has('0,0'), true);
  assert.equal(matches.has('0,1'), true);
  assert.equal(matches.has('0,2'), true);
  assert.equal(matches.has('0,3'), true);
  assert.equal(matches.has('1,3'), true);
  assert.equal(matches.has('2,3'), true);
  assert.equal(matches.size, 6);
});

test('match3 findHint finds valid adjacent swap and calculates score & stars', () => {
  const grid = [
    [{ type: 0 }, { type: 1 }, { type: 0 }, { type: 0 }],
    [{ type: 2 }, { type: 0 }, { type: 3 }, { type: 2 }],
    [{ type: 3 }, { type: 2 }, { type: 1 }, { type: 3 }],
    [{ type: 1 }, { type: 3 }, { type: 2 }, { type: 1 }],
  ];
  const hint = findHint(grid);
  assert.ok(hint !== null);
  assert.equal(calculateMatchGain(3, 1), 30);
  assert.equal(calculateMatchGain(4, 2), 70);
  assert.equal(calculateStars(true, 12, 25), 3);
  assert.equal(calculateStars(true, 5, 25), 2);
  assert.equal(calculateStars(true, 2, 25), 1);
  assert.equal(calculateStars(false, 0, 25), 0);
});

test('storyStore paginates long letters, clamps pages, and validates URLs', () => {
  const longText = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
  const pages = paginateLetter(longText, 180);
  assert.equal(pages.length, 3);
  assert.equal(clampPage(-2, 3), 0);
  assert.equal(clampPage(99, 3), 2);
  assert.equal(
    validateStoryInput({
      kind: 'song',
      title: 'Our Song',
      contributor: 'Me',
      content: 'Nice',
      artist: 'Artist',
      artwork_url: '',
      listening_url: 'https://open.spotify.com/track/12345',
      status: 'published',
    }),
    null
  );
  assert.ok(
    validateStoryInput({
      kind: 'song',
      title: 'Bad Link',
      contributor: 'Me',
      content: '',
      artist: 'A',
      artwork_url: '',
      listening_url: 'https://example.com/bad',
      status: 'published',
    }) !== null
  );
});

test('foreverStore date grid, shifting, marked dates, and tree wish capping work cleanly', () => {
  assert.equal(shiftIsoDate('2026-03-31', 1), '2026-04-01');
  assert.equal(shiftIsoDate('2026-03-01', -1), '2026-02-28');
  const march2026 = buildMonthGrid(2026, 3);
  assert.equal(march2026.filter((d) => d !== null).length, 31);

  const entries: DiaryEntry[] = [
    { id: '1', authorName: 'Zoe', entryDate: '2026-03-16', body: 'Hello', updatedAt: '', photos: [] },
    { id: '2', authorName: 'Alex', entryDate: '2026-03-16', body: 'Hi', updatedAt: '', photos: [] },
  ];
  const dayEntries = entriesForDate(entries, '2026-03-16');
  assert.equal(dayEntries[0].authorName, 'Alex');
  assert.equal(markedDates(entries).has('2026-03-16'), true);

  const wishes: GardenWish[] = [
    { id: '1', authorName: 'A', body: 'w1', createdAt: '' },
    { id: '2', authorName: 'B', body: 'w2', createdAt: '' },
    { id: '3', authorName: 'A', body: 'w3', createdAt: '' },
  ];
  assert.deepEqual(
    latestWishes(wishes, 2).map((w) => w.id),
    ['2', '3']
  );
});
