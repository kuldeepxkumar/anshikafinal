import { useEffect, useRef, useState } from 'react';
import { CANDY, MOMENTS_LEVELS } from '../../data/momentsData';
import {
  calculateMatchGain,
  calculateStars,
  findHint,
  findMatches,
  momentPhotoForLevel,
  type MomentsProgress,
} from '../../utils/match3';

interface Tile {
  id: number;
  type: number;
  r: number;
  c: number;
  popping?: boolean;
  hint?: boolean;
}

interface FloatingScore {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
}

interface CandyMatchGameProps {
  levelIndex: number;
  progress: MomentsProgress;
  onUpdateProgress: (next: MomentsProgress) => void;
  onClose: () => void;
  onNextLevel: (nextIndex: number) => void;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function CandyMatchGame({
  levelIndex,
  progress,
  onUpdateProgress,
  onClose,
  onNextLevel,
}: CandyMatchGameProps) {
  const L = MOMENTS_LEVELS[levelIndex];
  const N = L.n;
  const T = L.types;
  const goal = L.goal;

  const tileIdRef = useRef(0);
  const floatIdRef = useRef(0);
  const deadRef = useRef(false);
  const busyRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ tile: Tile; x: number; y: number } | null>(null);

  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(L.moves);
  const [collected, setCollected] = useState<number[]>(() => Array(6).fill(0));
  const [floats, setFloats] = useState<FloatingScore[]>([]);
  const [outcome, setOutcome] = useState<{ win: boolean; stars: number } | null>(null);
  const [unlockedPhoto, setUnlockedPhoto] = useState<string | null>(null);

  const gridRef = useRef<(Tile | null)[][]>([]);
  const scoreRef = useRef(0);
  const movesRef = useRef(L.moves);
  const collectedRef = useRef<number[]>(Array(6).fill(0));

  const syncTiles = () => {
    const flat: Tile[] = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const t = gridRef.current[r]?.[c];
        if (t) flat.push({ ...t });
      }
    }
    setTiles(flat);
  };

  const clearHints = () => {
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (gridRef.current[r]?.[c]) gridRef.current[r][c]!.hint = false;
      }
    }
  };

  const armHint = () => {
    clearHints();
    hintTimerRef.current = window.setTimeout(() => {
      if (deadRef.current || busyRef.current || outcome) return;
      const pair = findHint(gridRef.current);
      if (pair) {
        for (const [r, c] of pair) {
          if (gridRef.current[r]?.[c]) gridRef.current[r][c]!.hint = true;
        }
        syncTiles();
      }
    }, 4500);
  };

  const buildInitialGrid = () => {
    const g: (Tile | null)[][] = Array.from({ length: N }, () => Array(N).fill(null));
    const randType = (r: number, c: number) => {
      let t = 0;
      let tries = 0;
      do {
        t = Math.floor(Math.random() * T);
        tries++;
      } while (
        tries < 20 &&
        ((c >= 2 && g[r][c - 1]?.type === t && g[r][c - 2]?.type === t) ||
          (r >= 2 && g[r - 1][c]?.type === t && g[r - 2][c]?.type === t))
      );
      return t;
    };
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        g[r][c] = { id: ++tileIdRef.current, type: randType(r, c), r, c };
      }
    }
    let k = 0;
    while (!findHint(g) && k++ < 15) {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          g[r][c] = { id: ++tileIdRef.current, type: randType(r, c), r, c };
        }
      }
    }
    gridRef.current = g;
    syncTiles();
  };

  useEffect(() => {
    deadRef.current = false;
    busyRef.current = false;
    scoreRef.current = 0;
    movesRef.current = L.moves;
    collectedRef.current = Array(6).fill(0);
    setScore(0);
    setMoves(L.moves);
    setCollected(Array(6).fill(0));
    setOutcome(null);
    setUnlockedPhoto(null);
    setSelectedId(null);
    buildInitialGrid();
    armHint();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      deadRef.current = true;
      clearHints();
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelIndex]);

  const progressNow = () => (goal.kind === 'score' ? scoreRef.current : collectedRef.current[goal.t]);

  const finishGame = (win: boolean) => {
    clearHints();
    const stars = calculateStars(win, movesRef.current, L.moves);
    if (win) {
      const nextStars = [...progress.stars];
      nextStars[levelIndex] = Math.max(nextStars[levelIndex] || 0, stars);
      const nextProg: MomentsProgress = {
        unlocked: Math.max(progress.unlocked, Math.min(MOMENTS_LEVELS.length, levelIndex + 2)),
        stars: nextStars,
      };
      onUpdateProgress(nextProg);
      setUnlockedPhoto(momentPhotoForLevel(nextProg, levelIndex));
    }
    setOutcome({ win, stars });
  };

  const resolveBoard = async () => {
    let combo = 0;
    while (true) {
      const matched = findMatches(gridRef.current);
      if (!matched.size) break;
      combo++;
      const gain = calculateMatchGain(matched.size, combo);
      scoreRef.current += gain;
      setScore(scoreRef.current);

      let sr = 0;
      let sc = 0;
      for (const key of matched) {
        const [r, c] = key.split(',').map(Number);
        const t = gridRef.current[r]?.[c];
        if (!t) continue;
        collectedRef.current[t.type]++;
        t.popping = true;
        sr += r;
        sc += c;
      }
      setCollected([...collectedRef.current]);
      syncTiles();

      const fid = ++floatIdRef.current;
      setFloats((prev) => [
        ...prev,
        {
          id: fid,
          text: `${combo > 1 ? 'Sweet! ' : ''}+${gain}`,
          xPct: ((sc / matched.size + 0.5) / N) * 100,
          yPct: ((sr / matched.size + 0.5) / N) * 100,
        },
      ]);
      window.setTimeout(() => setFloats((prev) => prev.filter((f) => f.id !== fid)), 850);

      await sleep(230);
      if (deadRef.current) return;

      // Remove matched and drop tiles
      for (const key of matched) {
        const [r, c] = key.split(',').map(Number);
        gridRef.current[r][c] = null;
      }

      for (let c = 0; c < N; c++) {
        let writeRow = N - 1;
        for (let r = N - 1; r >= 0; r--) {
          const t = gridRef.current[r][c];
          if (t) {
            gridRef.current[r][c] = null;
            gridRef.current[writeRow][c] = t;
            t.r = writeRow;
            t.c = c;
            writeRow--;
          }
        }
        for (let r = writeRow; r >= 0; r--) {
          gridRef.current[r][c] = {
            id: ++tileIdRef.current,
            type: Math.floor(Math.random() * T),
            r,
            c,
          };
        }
      }
      syncTiles();
      await sleep(260);
      if (deadRef.current) return;
    }

    if (progressNow() >= goal.v) {
      finishGame(true);
      return;
    }
    if (movesRef.current <= 0) {
      finishGame(false);
      return;
    }
    if (!findHint(gridRef.current)) {
      buildInitialGrid();
      await sleep(250);
    }
  };

  const tryMove = async (r1: number, c1: number, r2: number, c2: number) => {
    if (busyRef.current || outcome) return;
    const a = gridRef.current[r1]?.[c1];
    const b = gridRef.current[r2]?.[c2];
    if (!a || !b) return;

    busyRef.current = true;
    clearHints();
    setSelectedId(null);

    // Swap
    gridRef.current[r1][c1] = b;
    gridRef.current[r2][c2] = a;
    a.r = r2;
    a.c = c2;
    b.r = r1;
    b.c = c1;
    syncTiles();

    await sleep(210);
    if (deadRef.current) return;

    if (!findMatches(gridRef.current).size) {
      // Revert invalid swap
      gridRef.current[r1][c1] = a;
      gridRef.current[r2][c2] = b;
      a.r = r1;
      a.c = c1;
      b.r = r2;
      b.c = c2;
      syncTiles();
      await sleep(210);
      busyRef.current = false;
      armHint();
      return;
    }

    movesRef.current--;
    setMoves(movesRef.current);
    await resolveBoard();
    busyRef.current = false;
    if (!deadRef.current && !outcome) armHint();
  };

  const handleTilePointerDown = (tile: Tile, e: React.PointerEvent) => {
    if (busyRef.current || outcome) return;
    dragStartRef.current = { tile, x: e.clientX, y: e.clientY };

    if (selectedId === null) {
      setSelectedId(tile.id);
      return;
    }
    if (selectedId === tile.id) {
      setSelectedId(null);
      return;
    }
    const sel = tiles.find((t) => t.id === selectedId);
    if (sel && Math.abs(sel.r - tile.r) + Math.abs(sel.c - tile.c) === 1) {
      void tryMove(sel.r, sel.c, tile.r, tile.c);
    } else {
      setSelectedId(tile.id);
    }
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    const start = dragStartRef.current;
    if (!start || busyRef.current || outcome) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 22) return;
    dragStartRef.current = null;
    const dr = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
    const dc = dr ? 0 : Math.sign(dx);
    const r2 = start.tile.r + dr;
    const c2 = start.tile.c + dc;
    if (r2 >= 0 && c2 >= 0 && r2 < N && c2 < N) {
      void tryMove(start.tile.r, start.tile.c, r2, c2);
    }
  };

  const currentVal = goal.kind === 'score' ? score : collected[goal.t];
  const pct = Math.min(100, (currentVal / goal.v) * 100);
  const hasNext = levelIndex + 1 < MOMENTS_LEVELS.length;

  return (
    <div className="gm" role="dialog" aria-modal="true" aria-label={`Level ${levelIndex + 1}`}>
      <div className="gm-box">
        <div className="gm-top">
          <button type="button" className="gm-back" aria-label="Back to level map" onClick={onClose}>
            ←
          </button>
          <div className="gm-lv">Level {levelIndex + 1}</div>
          <div className="gm-moves">
            <b>{moves}</b>
            <span>moves</span>
          </div>
        </div>

        <div className="gm-goal">
          <span className="gm-what">
            {goal.kind === 'score' ? (
              <>
                Reach <b>{goal.v}</b> pts
              </>
            ) : (
              <>
                Collect{' '}
                <i
                  className="mini"
                  style={
                    { '--c': CANDY[goal.t].c, '--d': CANDY[goal.t].d } as React.CSSProperties
                  }
                >
                  {CANDY[goal.t].s}
                </i>
              </>
            )}
          </span>
          <span className="gm-count">
            {Math.min(currentVal, goal.v)} / {goal.v}
          </span>
          <div className="bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div
          className="board"
          style={{ '--n': N } as React.CSSProperties}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={() => {
            dragStartRef.current = null;
          }}
          onPointerCancel={() => {
            dragStartRef.current = null;
          }}
        >
          <div className="cells">
            {tiles.map((t) => {
              const C = CANDY[t.type];
              return (
                <div
                  key={t.id}
                  className="tile"
                  style={{ transform: `translate(${t.c * 100}%, ${t.r * 100}%)` }}
                  onPointerDown={(e) => handleTilePointerDown(t, e)}
                >
                  <span
                    className={`gem ${selectedId === t.id ? 'sel' : ''} ${t.popping ? 'pop' : ''} ${t.hint ? 'hint' : ''}`}
                    style={{ '--c': C.c, '--d': C.d } as React.CSSProperties}
                  >
                    {C.s}
                  </span>
                </div>
              );
            })}
          </div>
          {floats.map((f) => (
            <div key={f.id} className="fl" style={{ left: `${f.xPct}%`, top: `${f.yPct}%` }}>
              {f.text}
            </div>
          ))}
        </div>

        <p className="gm-tip">Match 3 or more sweets in a row ♡</p>

        {outcome && (
          <div className={`gm-end ${outcome.win && unlockedPhoto ? 'has-photo' : ''}`}>
            <div>
              {outcome.win ? (
                <>
                  <h3>Level Complete!</h3>
                  <div className="big-stars">
                    {[0, 1, 2].map((k) => (
                      <i
                        key={k}
                        className={k < outcome.stars ? 'on' : ''}
                        style={{ animationDelay: `${0.4 + k * 0.35}s` }}
                      >
                        ★
                      </i>
                    ))}
                  </div>
                  <p>You made it shine ♡</p>
                  {unlockedPhoto && (
                    <div className="win-photo">
                      <img src={unlockedPhoto} alt={`Our moment ${levelIndex + 1}`} />
                    </div>
                  )}
                  <div className="row">
                    {hasNext && (
                      <button
                        type="button"
                        className="pill next"
                        onClick={() => onNextLevel(levelIndex + 1)}
                      >
                        Next level →
                      </button>
                    )}
                    <button type="button" className="pill plain level-map" onClick={onClose}>
                      Level map
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3>So close ♡</h3>
                  <p>No moves left — try once more, my love.</p>
                  <div className="row">
                    <button
                      type="button"
                      className="pill again"
                      onClick={() => {
                        setOutcome(null);
                        scoreRef.current = 0;
                        movesRef.current = L.moves;
                        collectedRef.current = Array(6).fill(0);
                        setScore(0);
                        setMoves(L.moves);
                        setCollected(Array(6).fill(0));
                        buildInitialGrid();
                        armHint();
                      }}
                    >
                      Try again
                    </button>
                    <button type="button" className="pill plain level-map" onClick={onClose}>
                      Level map
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
