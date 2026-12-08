import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  MONTHS,
  WEEKDAYS,
  buildMonthGrid,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from '../../utils/foreverStore';

interface GardenCalendarProps {
  selected: string | null;
  marked: Set<string>;
  onSelect: (isoDate: string) => void;
}

export function GardenCalendar({ selected, marked, onSelect }: GardenCalendarProps) {
  const today = todayIso();
  const initial = parseIsoDate(selected ?? today);
  const [cursor, setCursor] = useState({ y: initial.y, m: initial.m });
  const [pickingMonth, setPickingMonth] = useState(false);

  const shiftMonth = (delta: number) => {
    setCursor(({ y, m }) => {
      const next = m + delta;
      if (next < 1) return { y: y - 1, m: 12 };
      if (next > 12) return { y: y + 1, m: 1 };
      return { y, m: next };
    });
  };

  return (
    <section aria-label="Calendar">
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="grid size-8 place-items-center rounded-full transition-colors hover:bg-black/5"
          onClick={() =>
            pickingMonth ? setCursor((c) => ({ ...c, y: c.y - 1 })) : shiftMonth(-1)
          }
          aria-label={pickingMonth ? 'Previous year' : 'Previous month'}
        >
          <ChevronLeft className="size-5" />
        </button>

        <button
          type="button"
          className="rounded-md px-2 py-0.5 text-lg font-semibold hover:bg-black/5"
          onClick={() => setPickingMonth((v) => !v)}
          aria-expanded={pickingMonth}
          aria-label="Choose month and year"
        >
          {pickingMonth ? cursor.y : `${MONTHS[cursor.m - 1] ?? ''} ${cursor.y}`}
        </button>

        <button
          type="button"
          className="grid size-8 place-items-center rounded-full transition-colors hover:bg-black/5"
          onClick={() =>
            pickingMonth ? setCursor((c) => ({ ...c, y: c.y + 1 })) : shiftMonth(1)
          }
          aria-label={pickingMonth ? 'Next year' : 'Next month'}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {pickingMonth ? (
        <div className="mt-2 grid grid-cols-3 gap-1">
          {MONTHS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setCursor((c) => ({ ...c, m: idx + 1 }));
                setPickingMonth(false);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                idx + 1 === cursor.m
                  ? 'bg-[var(--scene-rose)] text-white'
                  : 'hover:bg-black/5'
              }`}
            >
              {label.slice(0, 3)}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-1 grid grid-cols-7 text-center">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1 text-xs font-semibold opacity-65">
              {day}
            </div>
          ))}
          {buildMonthGrid(cursor.y, cursor.m).map((day, idx) => {
            if (day === null) return <div key={`b-${idx}`} />;
            const iso = toIsoDate(cursor.y, cursor.m, day);
            const hasMemory = marked.has(iso);
            const isSelected = iso === selected;
            const isToday = iso === today;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => onSelect(iso)}
                aria-label={`${day} ${MONTHS[cursor.m - 1] ?? ''} ${cursor.y}${hasMemory ? ', has memories' : ''}`}
                aria-pressed={isSelected}
                className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full text-[0.95rem] font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[var(--scene-rose)] text-white'
                    : isToday
                      ? 'ring-1 ring-[var(--scene-rose)] hover:bg-black/5'
                      : 'hover:bg-black/5'
                }`}
              >
                {day}
                {hasMemory && (
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-0.5 text-[0.6rem] leading-none ${
                      isSelected ? 'text-[var(--scene-gold)]' : 'text-[var(--scene-rose)]'
                    }`}
                  >
                    ✿
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
