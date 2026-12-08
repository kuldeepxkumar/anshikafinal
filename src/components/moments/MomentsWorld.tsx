import { useMemo, useState } from 'react';
import {
  LEVEL_COLORS,
  LEVEL_POINTS,
  MOMENTS_LEVELS,
  UNLOCK_ALL_MOMENTS,
} from '../../data/momentsData';
import { UNIVERSE_ASSETS } from '../../data/universeConfig';
import {
  allMomentsComplete,
  loadMomentsProgress,
  momentPhotoForLevel,
  saveMomentsProgress,
  type MomentsProgress,
} from '../../utils/match3';
import { CandyMatchGame } from './CandyMatchGame';

interface MomentsWorldProps {
  onClose: () => void;
}

const SWEETS = ['🍬', '🍭', '🍓', '🍒', '💗', '⭐', '🍩', '🧁'];
const MAP_DECOS: [string, number, number][] = [
  ['☁️', 4, 12],
  ['🍭', 90, 26],
  ['🌸', 6, 42],
  ['☁️', 88, 56],
  ['🧁', 5, 70],
  ['🍬', 91, 82],
  ['🌸', 8, 98],
  ['☁️', 88, 112],
  ['🍭', 10, 128],
];

function segmentPath(i: number): string {
  const p0 = LEVEL_POINTS[Math.max(0, i - 1)];
  const p1 = LEVEL_POINTS[i];
  const p2 = LEVEL_POINTS[i + 1];
  const p3 = LEVEL_POINTS[Math.min(LEVEL_POINTS.length - 1, i + 2)];
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
  const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  return `M${p1[0]} ${p1[1]} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
}

export function MomentsWorld({ onClose }: MomentsWorldProps) {
  const [progress, setProgress] = useState<MomentsProgress>(() => loadMomentsProgress());
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [shakingIdx, setShakingIdx] = useState<number | null>(null);

  const floatingSweets = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        icon: SWEETS[i % SWEETS.length],
        left: `${(2 + ((i * 8.3) % 92)).toFixed(1)}%`,
        top: `${(4 + ((i * 15.7) % 88)).toFixed(1)}%`,
        size: `${(1.1 + (i % 4) * 0.25).toFixed(2)}rem`,
        duration: `${5 + (i % 5)}s`,
        delay: `${-(i * 0.65).toFixed(2)}s`,
      })),
    []
  );

  const updateProgress = (next: MomentsProgress) => {
    setProgress(next);
    saveMomentsProgress(next);
  };

  const unlockedCount = UNLOCK_ALL_MOMENTS
    ? MOMENTS_LEVELS.length
    : Math.min(MOMENTS_LEVELS.length, progress.unlocked);

  const totalStars = progress.stars.reduce((acc, s) => acc + (s || 0), 0);
  const completedCount = MOMENTS_LEVELS.filter((_, i) => Number(progress.stars[i]) > 0).length;

  let currentIdx = -1;
  for (let i = 0; i < unlockedCount; i++) {
    if (!(progress.stars[i] > 0)) {
      currentIdx = i;
      break;
    }
  }

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 1900);
  };

  const unlockedPhotos = MOMENTS_LEVELS.map((_, i) => ({
    index: i,
    src: momentPhotoForLevel(progress, i),
  })).filter((p): p is { index: number; src: string } => p.src !== null);

  return (
    <div className="universe-root">
      <div className="lv" role="region" aria-label="Our Moments">
        <img className="lv-bg" src={UNIVERSE_ASSETS.doorsBg} alt="" />
        <div className="lv-veil" aria-hidden="true" />
        {floatingSweets.map((s) => (
          <span
            key={s.id}
            className="candy"
            aria-hidden="true"
            style={{
              left: s.left,
              top: s.top,
              fontSize: s.size,
              animationDuration: s.duration,
              animationDelay: s.delay,
            }}
          >
            {s.icon}
          </span>
        ))}

        <h2>☾ Our Moments</h2>
        <p className="sub">
          {allMomentsComplete(progress)
            ? `Every moment unlocked · ★ ${totalStars} / ${MOMENTS_LEVELS.length * 3} ♡`
            : `${completedCount} / ${MOMENTS_LEVELS.length} photos unlocked · ★ ${totalStars} / ${MOMENTS_LEVELS.length * 3}`}
        </p>

        {unlockedPhotos.length > 0 && (
          <div className="moments-gallery" aria-label="Unlocked moment photos">
            {unlockedPhotos.map(({ index, src }) => (
              <button
                key={index}
                type="button"
                className="moment-thumb"
                aria-label={`Open moment ${index + 1}`}
                onClick={() => setLightboxIdx(index)}
              >
                <img src={src} alt={`Our moment ${index + 1}`} loading="lazy" />
                <span>Moment {index + 1} ♡</span>
              </button>
            ))}
          </div>
        )}

        <div className="map">
          <svg viewBox="0 0 100 165" aria-hidden="true">
            {LEVEL_POINTS.slice(0, -1).map((_, i) => {
              const d = segmentPath(i);
              return (
                <g key={i}>
                  <path className="rope-base" d={d} />
                  <path className="rope" d={d} />
                  {i + 1 < unlockedCount && (
                    <path
                      className="rope-lit"
                      pathLength={1}
                      d={d}
                      style={{ animationDelay: `${(0.9 + i * 0.3).toFixed(2)}s` }}
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {MAP_DECOS.map(([emoji, x, y], k) => (
            <span
              key={k}
              className="deco"
              style={{
                left: `${x}%`,
                top: `${y / 1.65}%`,
                animationDelay: `${-k * 1.3}s`,
              }}
              aria-hidden="true"
            >
              {emoji}
            </span>
          ))}

          <div className="ribbon" style={{ top: '94%' }}>
            ✦ Moments Lane ✦
          </div>

          {LEVEL_POINTS.map(([x, y], i) => {
            const locked = i >= unlockedCount;
            const isCur = i === currentIdx;
            const stars = progress.stars[i] || 0;
            return (
              <button
                key={i}
                type="button"
                className={`node${isCur ? ' cur' : ''}${locked ? ' lock' : ''}${shakingIdx === i ? ' shake' : ''}`}
                style={
                  {
                    left: `${x}%`,
                    top: `${y / 1.65}%`,
                    '--n': LEVEL_COLORS[i],
                    animationDelay: `${(0.3 + i * 0.2).toFixed(2)}s`,
                  } as React.CSSProperties
                }
                aria-label={`Level ${i + 1}${locked ? ' locked' : ''}`}
                onClick={() => {
                  if (locked) {
                    setShakingIdx(i);
                    window.setTimeout(() => setShakingIdx(null), 480);
                    showToast('Finish the level before ♡');
                  } else {
                    setActiveLevel(i);
                  }
                }}
              >
                <span>{i + 1}</span>
                {!locked && (
                  <em className="st">
                    {[0, 1, 2].map((s) => (
                      <i key={s} className={s < stars ? 'on' : ''}>
                        ★
                      </i>
                    ))}
                  </em>
                )}
                {(i === 4 || i === 9) && !isCur && (
                  <span className="crown" aria-hidden="true">
                    👑
                  </span>
                )}
                {isCur && (
                  <span className="me" aria-hidden="true">
                    ♥
                  </span>
                )}
                {locked && (
                  <span className="lockb" aria-hidden="true">
                    🔒
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button type="button" className="leave" onClick={onClose}>
          ← Back to the doors
        </button>

        {toastMsg && (
          <div className="tag glass" role="status">
            {toastMsg}
          </div>
        )}

        {activeLevel !== null && (
          <CandyMatchGame
            levelIndex={activeLevel}
            progress={progress}
            onUpdateProgress={updateProgress}
            onClose={() => setActiveLevel(null)}
            onNextLevel={(next) => setActiveLevel(next)}
          />
        )}

        {lightboxIdx !== null && momentPhotoForLevel(progress, lightboxIdx) && (
          <div
            className="moment-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Our moment ${lightboxIdx + 1}`}
            onClick={() => setLightboxIdx(null)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              <img
                src={momentPhotoForLevel(progress, lightboxIdx)!}
                alt={`Our moment ${lightboxIdx + 1}`}
              />
              <p>Moment {lightboxIdx + 1} ♡</p>
              <button
                type="button"
                className="pill plain"
                onClick={() => setLightboxIdx(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
