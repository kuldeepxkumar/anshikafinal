import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { SOFT_SONGS, UNIVERSE_CONFIG, type SongTrack } from '../../data/universeConfig';

export interface MusicPlayerHandle {
  toggle: () => void;
  stop: () => void;
  isPlaying: () => boolean;
}

interface MusicPlayerProps {
  onPlayingChange?: (playing: boolean) => void;
}

export const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(function MusicPlayer(
  { onPlayingChange },
  ref
) {
  const [tracks, setTracks] = useState<SongTrack[]>(() =>
    (UNIVERSE_CONFIG.songs.length ? UNIVERSE_CONFIG.songs : SOFT_SONGS).slice()
  );
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seekVal, setSeekVal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const playingRef = useRef(false);

  const showNote = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    playingRef.current = playing;
    onPlayingChange?.(playing);
  }, [playing, onPlayingChange]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = tracks[0]?.src ?? '';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (audio.duration) {
        setSeekVal(Math.round((audio.currentTime / audio.duration) * 1000));
      }
    };
    const onEnded = () => {
      setCurrent((prev) => (prev + 1) % tracks.length);
    };
    const onError = () => {
      setPlaying(false);
      showNote('Click the ♪ circle to choose a song from your device.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    const track = tracks[current];
    if (!audio || !track) return;
    if (audio.src !== new URL(track.src, window.location.origin).href && !track.src.startsWith('blob:')) {
      audio.src = track.src;
      setSeekVal(0);
      if (playingRef.current) {
        void audio.play().catch(() => setPlaying(false));
      }
    } else if (track.src.startsWith('blob:') && audio.src !== track.src) {
      audio.src = track.src;
      setSeekVal(0);
      if (playingRef.current) {
        void audio.play().catch(() => setPlaying(false));
      }
    }
  }, [current, tracks]);

  const playNow = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 1;
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        setPlaying(false);
        showNote('Click the ♪ circle to pick an mp3 from your device.');
      });
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingRef.current) {
      audio.pause();
      setPlaying(false);
    } else {
      playNow();
    }
  };

  const stop = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setSeekVal(0);
    setPlaying(false);
  };

  const skip = (step: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextIdx = (current + step + tracks.length) % tracks.length;
    setCurrent(nextIdx);
    const track = tracks[nextIdx];
    if (track) {
      audio.src = track.src;
      setSeekVal(0);
      if (playingRef.current) playNow();
    }
  };

  useImperativeHandle(ref, () => ({
    toggle,
    stop,
    isPlaying: () => playingRef.current,
  }));

  const currentTrack = tracks[current] ?? { title: 'Our Song ♡', src: '' };

  return (
    <>
      <div className="keepsake song-col reveal">
        <div className={`player ${playing ? 'on' : ''}`} id="player">
          <div className="head">
            <button
              type="button"
              className="disc"
              id="btnPick"
              aria-label="Choose a song from this device"
              onClick={() => fileInputRef.current?.click()}
            >
              ♫
            </button>
            <div className="name" id="songName">
              {currentTrack.title}
            </div>
          </div>
          <div className="controls">
            <button type="button" id="btnPrev" aria-label="Previous song" onClick={() => skip(-1)}>
              <svg viewBox="0 0 24 24">
                <path d="M5 4h3v16H5zM20 4v16L9 12z" />
              </svg>
            </button>
            <button
              type="button"
              className="play"
              id="btnPlay"
              aria-label={playing ? 'Pause' : 'Play'}
              onClick={toggle}
            >
              {playing ? (
                <svg viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M7 4l13 8-13 8z" />
                </svg>
              )}
            </button>
            <button type="button" id="btnNext" aria-label="Next song" onClick={() => skip(1)}>
              <svg viewBox="0 0 24 24">
                <path d="M16 4h3v16h-3zM4 4l11 8-11 8z" />
              </svg>
            </button>
          </div>
          <input
            className="seek"
            id="seek"
            type="range"
            min={0}
            max={1000}
            value={seekVal}
            aria-label="Song position"
            style={{ '--p': `${seekVal / 10}%` } as React.CSSProperties}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSeekVal(v);
              if (audioRef.current && audioRef.current.duration) {
                audioRef.current.currentTime = (v / 1000) * audioRef.current.duration;
              }
            }}
          />
          <input
            ref={fileInputRef}
            id="songFile"
            type="file"
            accept="audio/*"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (!files.length) return;
              const nextTracks = files.map((f) => ({
                title: f.name.replace(/\.[^.]+$/, ''),
                src: URL.createObjectURL(f),
              }));
              setTracks(nextTracks);
              setCurrent(0);
              if (audioRef.current) {
                audioRef.current.src = nextTracks[0].src;
                setSeekVal(0);
                playNow();
              }
              showNote(`Loaded ${files.length === 1 ? nextTracks[0].title : `${files.length} songs`}.`);
            }}
          />
          {playing && (
            <div className="eq" id="eqBox" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="note glass" role="status">
          {toast}
        </div>
      )}
    </>
  );
});
