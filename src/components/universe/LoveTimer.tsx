import { useEffect, useMemo, useRef, useState } from 'react';
import { UNIVERSE_CONFIG } from '../../data/universeConfig';
import { computeTimeElapsed, computeTotalDays, formatSinceDate, type TimeElapsed } from '../../utils/timeDiff';

const UNIT_KEYS: { key: keyof TimeElapsed; label: string }[] = [
  { key: 'Years', label: 'Years' },
  { key: 'Months', label: 'Months' },
  { key: 'Days', label: 'Days' },
  { key: 'Hours', label: 'Hours' },
  { key: 'Minutes', label: 'Mins' },
  { key: 'Seconds', label: 'Secs' },
];

function RollingValue({ value }: { value: string }) {
  const prevRef = useRef<string>(value);
  const prev = prevRef.current;

  useEffect(() => {
    prevRef.current = value;
  }, [value]);

  const chars = [...value];
  const prevChars = [...prev.padStart(chars.length, ' ')];

  return (
    <span aria-label={value} style={{ display: 'inline-flex' }}>
      {chars.map((ch, idx) => {
        const oldCh = prevChars[idx];
        const changed = oldCh !== ch;
        return (
          <span className="digit" key={`${idx}-${ch}`}>
            {changed && oldCh && oldCh !== ' ' && <span className="old">{oldCh}</span>}
            <span className={changed ? 'new' : ''}>{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

export function LoveTimer() {
  const startDate = useMemo(() => new Date(UNIVERSE_CONFIG.start), []);
  const [now, setNow] = useState(() => new Date());
  const arcRef = useRef<SVGCircleElement | null>(null);
  const cometRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const animate = () => {
      const part = (Date.now() % 60000) / 60000;
      if (arcRef.current) {
        arcRef.current.style.strokeDashoffset = String(1000 * (1 - part));
      }
      if (cometRef.current) {
        cometRef.current.setAttribute('transform', `rotate(${part * 360} 100 100)`);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const elapsed = computeTimeElapsed(startDate, now);
  const totalDays = String(computeTotalDays(startDate, now));
  const sinceLabel = formatSinceDate(startDate);

  return (
    <div className="timer reveal">
      <h2 className="glow">Every Second With You</h2>
      <p className="sub">Our Journey Together</p>
      <div className="orbit">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <linearGradient id="ringG" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffe3a8" />
              <stop offset=".5" stopColor="#ff6fbd" />
              <stop offset="1" stopColor="#b57bff" />
            </linearGradient>
          </defs>
          <circle
            cx="100"
            cy="100"
            r="95"
            fill="none"
            stroke="#ffd6ef"
            strokeOpacity=".35"
            strokeWidth="1.5"
            strokeDasharray="1 8.95"
            strokeLinecap="round"
          />
          <circle cx="100" cy="100" r="87" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="3" />
          <circle
            ref={arcRef}
            id="arc"
            cx="100"
            cy="100"
            r="87"
            fill="none"
            stroke="url(#ringG)"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={1000}
            strokeDasharray="1000"
            strokeDashoffset="1000"
            transform="rotate(-90 100 100)"
            style={{ filter: 'drop-shadow(0 0 4px #ff6fbd)' }}
          />
          <g ref={cometRef} id="comet">
            <circle cx="100" cy="13" r="9" fill="#ff8fd0" opacity=".35" />
            <text
              x="100"
              y="18.5"
              textAnchor="middle"
              fontSize="16"
              fill="#fff"
              style={{ filter: 'drop-shadow(0 0 4px #ff4fae)' }}
            >
              ♥
            </text>
          </g>
        </svg>
        <div className="core">
          <div className="heart">♥</div>
          <div className="total" id="total">
            <RollingValue value={totalDays} />
          </div>
          <div className="cap">days of us</div>
        </div>
      </div>

      <div className="cells glass" id="cells">
        {UNIT_KEYS.map(({ key, label }) => (
          <div className="cell" key={key}>
            <b data-k={key}>
              <RollingValue value={String(elapsed[key]).padStart(2, '0')} />
            </b>
            <i>{label}</i>
          </div>
        ))}
      </div>
      <p className="since" id="since">
        {sinceLabel}
      </p>
    </div>
  );
}
