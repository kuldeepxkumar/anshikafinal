import { useEffect, useRef, useState } from 'react';
import { UNIVERSE_ASSETS, UNIVERSE_CONFIG, type DoorId } from '../../data/universeConfig';
import { startCloudFlight, startHeroEffects } from './canvasSprites';
import { LoveTimer } from './LoveTimer';
import { LoveLetterModal } from './LoveLetterModal';
import { QuoteModal } from './QuoteModal';
import { MusicPlayer, type MusicPlayerHandle } from './MusicPlayer';
import { DoorsSection } from './DoorsSection';

interface BurstItem {
  id: number;
  x: number;
  y: number;
  kind: 'heart' | 'star';
}

interface UniversePageProps {
  skipIntro?: boolean;
  initialScrollToDoors?: boolean;
  onOpenWorld: (doorId: DoorId) => void;
}

const INTRO_WORDS = 'Our Little Universe ♡'.split(' ');

export function UniversePage({
  skipIntro = false,
  initialScrollToDoors = false,
  onOpenWorld,
}: UniversePageProps) {
  const [showIntro, setShowIntro] = useState(!skipIntro);
  const [introBright, setIntroBright] = useState(false);
  const [introHide, setIntroHide] = useState(false);

  const [travelling, setTravelling] = useState(false);
  const [travelShow, setTravelShow] = useState(false);
  const [travelBright, setTravelBright] = useState(false);
  const [travelHide, setTravelHide] = useState(false);

  const [lanternOn, setLanternOn] = useState(true);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [bursts, setBursts] = useState<BurstItem[]>([]);

  const heroRef = useRef<HTMLElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const introCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const travelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const musicRef = useRef<MusicPlayerHandle | null>(null);
  const burstIdRef = useRef(0);

  // Intro cloud flight sequence
  useEffect(() => {
    if (!showIntro) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      return;
    }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.classList.add('locked');
    const flight = introCanvasRef.current ? startCloudFlight(introCanvasRef.current, 0.45) : null;
    flight?.faster(0.9);

    const t1 = window.setTimeout(() => setIntroBright(true), calm ? 0 : 4300);
    const t2 = window.setTimeout(() => {
      setIntroHide(true);
      document.body.classList.remove('locked');
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
    }, calm ? 300 : 5000);
    const t3 = window.setTimeout(() => {
      flight?.stop();
      setShowIntro(false);
    }, calm ? 1000 : 7000);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      flight?.stop();
      document.body.classList.remove('locked');
    };
  }, [showIntro]);

  // Hero petals, fireflies, and shooting stars
  useEffect(() => {
    if (!heroCanvasRef.current || !heroRef.current) return;
    return startHeroEffects(heroCanvasRef.current, heroRef.current);
  }, []);

  // Reveal observer for hero cards
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll('.reveal').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  // Scroll straight to doors when returning from a world
  useEffect(() => {
    if (!initialScrollToDoors) return;
    const doors = document.getElementById('doors');
    doors?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
  }, [initialScrollToDoors]);

  const spawnBurst = (clientX: number, clientY: number, kind: 'heart' | 'star') => {
    const id = ++burstIdRef.current;
    setBursts((prev) => [...prev, { id, x: clientX, y: clientY, kind }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1050);
  };

  const handleTravelToDoors = () => {
    if (travelling) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTravelling(true);
    setTravelShow(false);
    setTravelBright(false);
    setTravelHide(false);
    document.body.classList.add('locked');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTravelShow(true);
        const flight = travelCanvasRef.current ? startCloudFlight(travelCanvasRef.current, 1) : null;
        flight?.faster(2.2);

        window.setTimeout(() => setTravelBright(true), calm ? 0 : 1800);
        window.setTimeout(() => {
          document.body.classList.remove('locked');
          document.getElementById('doors')?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
          flight?.faster(0.6);
          setTravelHide(true);
        }, calm ? 600 : 2500);
        window.setTimeout(() => {
          flight?.stop();
          setTravelling(false);
        }, calm ? 1200 : 3500);
      });
    });
  };

  const openQuote = () => {
    setQuoteIdx((i) => (quoteOpen ? (i + 1) % UNIVERSE_CONFIG.quotes.length : i));
    setQuoteOpen(true);
  };

  let letterCursor = 0;

  return (
    <div className="universe-root">
      {showIntro && (
        <div
          className={`intro ${introBright ? 'bright' : ''} ${introHide ? 'hide' : ''}`}
          id="intro"
          role="dialog"
          aria-label="Welcome"
        >
          <img className="sky" src={UNIVERSE_ASSETS.skyIntro} alt="" />
          <img className="sky near" src={UNIVERSE_ASSETS.skyIntro} alt="" />
          <div className="rays" />
          <canvas ref={introCanvasRef} id="introFx" aria-hidden="true" />
          <div className="vig" />
          <div className="title">
            <h1 id="introTitle" aria-label="Our Little Universe ♡">
              {INTRO_WORDS.map((word, wi) => (
                <span key={wi}>
                  <span className="word" aria-hidden="true">
                    {[...word].map((ch, ci) => {
                      const delay = 0.6 + letterCursor++ * 0.11;
                      return (
                        <span key={ci} style={{ animationDelay: `${delay}s` }}>
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                  {wi < INTRO_WORDS.length - 1 ? ' ' : ''}
                </span>
              ))}
            </h1>
          </div>
          <div className="bloom" />
        </div>
      )}

      {travelling && (
        <div
          className={`intro travel ${travelShow ? 'show' : ''} ${travelBright ? 'bright' : ''} ${travelHide ? 'hide' : ''}`}
        >
          <img className="sky" src={UNIVERSE_ASSETS.skyIntro} alt="" />
          <img className="sky near" src={UNIVERSE_ASSETS.skyIntro} alt="" />
          <div className="rays" />
          <canvas ref={travelCanvasRef} aria-hidden="true" />
          <div className="vig" />
          <p className="journey" role="status">
            Travelling to our new world…
          </p>
          <div className="bloom" />
        </div>
      )}

      <main>
        <section className="hero" id="hero" ref={heroRef}>
          <div className="backdrop">
            <div className="stick">
              <div className="scene" style={{ translate: '0 0' }}>
                <img
                  className="tree"
                  src={UNIVERSE_ASSETS.heroTree}
                  alt="Magical cherry blossom tree with hanging lanterns, hearts and stars"
                />
                <div className={`lantern-glow ${lanternOn ? 'on' : ''}`} id="lanternGlow" />

                <button
                  type="button"
                  className="spot"
                  style={{
                    left: '17.2%',
                    top: '18%',
                    height: '14%',
                    width: '6%',
                    transformOrigin: 'top center',
                    animation: 'swing 4s ease-in-out infinite',
                  }}
                  aria-label="Toggle lantern"
                  id="spotLantern"
                  onClick={() => setLanternOn((v) => !v)}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '26%', top: '18.5%', height: '9%', width: '5%' }}
                  aria-label="Release hearts"
                  onClick={(e) => spawnBurst(e.clientX, e.clientY, 'heart')}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '17%', top: '35%', height: '7%', width: '4%' }}
                  aria-label="Release hearts"
                  onClick={(e) => spawnBurst(e.clientX, e.clientY, 'heart')}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '31.9%', top: '22%', height: '7%', width: '4%' }}
                  aria-label="Starburst"
                  onClick={(e) => spawnBurst(e.clientX, e.clientY, 'star')}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '39%', top: '21%', height: '7%', width: '4%' }}
                  aria-label="Play our song"
                  id="spotMusic"
                  onClick={() => musicRef.current?.toggle()}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '43.6%', top: '27%', height: '9%', width: '5%' }}
                  aria-label="Open a love quote"
                  id="spotQuote"
                  onClick={openQuote}
                />
                <button
                  type="button"
                  className="spot"
                  style={{ left: '49.6%', top: '33%', height: '7%', width: '4%' }}
                  aria-label="Starburst"
                  onClick={(e) => spawnBurst(e.clientX, e.clientY, 'star')}
                />
              </div>

              <div className="shade" />
              <canvas ref={heroCanvasRef} id="heroFx" aria-hidden="true" />
              <div className="bursts" id="bursts">
                {bursts.map((b) => (
                  <div className="b" key={b.id} style={{ left: `${b.x}px`, top: `${b.y}px` }}>
                    {Array.from({ length: 14 }, (_, i) => {
                      const a = (i / 14) * Math.PI * 2;
                      const dist = 50 + (i % 5) * 14;
                      return (
                        <span
                          key={i}
                          style={
                            {
                              color: b.kind === 'heart' ? 'var(--rose)' : 'var(--gold)',
                              '--x': `${Math.cos(a) * dist}px`,
                              '--y': `${Math.sin(a) * dist}px`,
                            } as React.CSSProperties
                          }
                        >
                          {b.kind === 'heart' ? '♥' : '✦'}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <header className="top">
            <span className="brand glow">Our Little Universe ♡</span>
            <div className="tools">
              <button
                type="button"
                className="round glass"
                id="btnMusic"
                aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
                onClick={() => musicRef.current?.toggle()}
              >
                {isMusicPlaying ? '❚❚' : '♪'}
              </button>
              {isMusicPlaying && (
                <button
                  type="button"
                  className="round glass"
                  id="btnStop"
                  aria-label="Stop music"
                  onClick={() => musicRef.current?.stop()}
                >
                  ■
                </button>
              )}
              <button
                type="button"
                className="round glass"
                id="btnQuote"
                aria-label="Quotes"
                onClick={openQuote}
              >
                ❝
              </button>
            </div>
          </header>

          <div className="side-col">
            <LoveTimer />

            <div className="keepsake env-col reveal">
              <div className="env-wrap">
                <span className="bfly" style={{ left: '-.4rem', top: '-.6rem' }}>
                  <svg viewBox="0 0 64 52" aria-hidden="true">
                    <g fill="#ff9be6" stroke="#ffe3f8" strokeWidth="1.5">
                      <path d="M31 24C24 6 8 0 3 6s2 22 28 21z" />
                      <path d="M33 24C40 6 56 0 61 6s-2 22-28 21z" />
                      <path d="M31 28C16 27 9 36 14 44s16 3 17-16z" />
                      <path d="M33 28c15-1 22 8 17 16s-16 3-17-16z" />
                    </g>
                    <path
                      d="M32 18v22M32 19l-5-8M32 19l5-8"
                      stroke="#fff"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span
                  className="bfly"
                  style={{ right: '-.2rem', top: '-1.4rem', width: '3.1rem', animationDelay: '-2.5s' }}
                >
                  <svg viewBox="0 0 64 52" aria-hidden="true">
                    <g fill="#ff9be6" stroke="#ffe3f8" strokeWidth="1.5">
                      <path d="M31 24C24 6 8 0 3 6s2 22 28 21z" />
                      <path d="M33 24C40 6 56 0 61 6s-2 22-28 21z" />
                      <path d="M31 28C16 27 9 36 14 44s16 3 17-16z" />
                      <path d="M33 28c15-1 22 8 17 16s-16 3-17-16z" />
                    </g>
                    <path
                      d="M32 18v22M32 19l-5-8M32 19l5-8"
                      stroke="#fff"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span
                  className="bfly"
                  style={{ left: '-.8rem', top: '48%', width: '2rem', animationDelay: '-4.5s' }}
                >
                  <svg viewBox="0 0 64 52" aria-hidden="true">
                    <g fill="#ff9be6" stroke="#ffe3f8" strokeWidth="1.5">
                      <path d="M31 24C24 6 8 0 3 6s2 22 28 21z" />
                      <path d="M33 24C40 6 56 0 61 6s-2 22-28 21z" />
                      <path d="M31 28C16 27 9 36 14 44s16 3 17-16z" />
                      <path d="M33 28c15-1 22 8 17 16s-16 3-17-16z" />
                    </g>
                    <path
                      d="M32 18v22M32 19l-5-8M32 19l5-8"
                      stroke="#fff"
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <button
                  type="button"
                  className="env"
                  id="btnEnvelope"
                  aria-label="Open the envelope"
                  onClick={() => setLetterOpen(true)}
                >
                  <img
                    src={UNIVERSE_ASSETS.envelope}
                    width={900}
                    height={593}
                    alt="Pink envelope with a ribbon, a heart seal and an Open me tag"
                  />
                </button>
              </div>
            </div>

            <MusicPlayer ref={musicRef} onPlayingChange={setIsMusicPlaying} />
          </div>

          <div className="cta">
            <p className="ask glow">Ready to explore our little universe?</p>
            <button
              type="button"
              className="btn-magic"
              id="btnExplore"
              onClick={handleTravelToDoors}
            >
              Move to Our New World →
            </button>
            <p className="muted italic">Scroll to discover more…</p>
            <div className="chev">⌄</div>
          </div>
        </section>

        <DoorsSection onOpenWorld={onOpenWorld} />
      </main>

      <LoveLetterModal open={letterOpen} onClose={() => setLetterOpen(false)} />
      <QuoteModal
        open={quoteOpen}
        quoteIndex={quoteIdx}
        onNext={() => setQuoteIdx((i) => (i + 1) % UNIVERSE_CONFIG.quotes.length)}
        onClose={() => setQuoteOpen(false)}
      />
    </div>
  );
}
