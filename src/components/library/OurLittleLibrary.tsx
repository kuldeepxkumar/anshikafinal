import { useEffect, useMemo, useRef, useState } from 'react';
import { MOMENTS_IMAGES } from '../../data/momentsData';
import { SOFT_SONGS } from '../../data/universeConfig';

interface AlbumPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  chapter: string;
  favorite?: boolean;
}

interface AlbumSong {
  id: string;
  title: string;
  artist: string;
  note: string;
  url: string;
}

const STORAGE_PHOTOS_KEY = 'our-little-library-photos';
const STORAGE_BOOKMARKS_KEY = 'our-little-library-bookmarks';

const DEFAULT_PHOTOS: AlbumPhoto[] = [
  {
    id: 'm1',
    src: MOMENTS_IMAGES[0],
    title: 'First Spark',
    caption: 'Where our favourite chapter quietly began.',
    chapter: 'Beginnings',
  },
  {
    id: 'm2',
    src: MOMENTS_IMAGES[1],
    title: 'Warm Golden Hour',
    caption: 'A soft afternoon worth holding onto forever.',
    chapter: 'Beginnings',
  },
  {
    id: 'm3',
    src: MOMENTS_IMAGES[2],
    title: 'Little Miracles',
    caption: 'Ordinary days turned unforgettable with you.',
    chapter: 'Together',
  },
  {
    id: 'm4',
    src: MOMENTS_IMAGES[3],
    title: 'Quiet Smiles',
    caption: 'The moments between words that mean the most.',
    chapter: 'Together',
  },
  {
    id: 'm5',
    src: MOMENTS_IMAGES[4],
    title: 'Under Starlight',
    caption: 'Every star feels brighter when you are near.',
    chapter: 'Under the Stars',
  },
  {
    id: 'm6',
    src: MOMENTS_IMAGES[5],
    title: 'Always Ours',
    caption: 'Tucked safely inside our little library.',
    chapter: 'Under the Stars',
  },
];

const DEFAULT_SONGS: AlbumSong[] = [
  {
    id: 's1',
    title: 'Moonlight ♡',
    artist: 'Our Universe Soundtrack',
    note: 'Soft piano notes for quiet late-night talks.',
    url: SOFT_SONGS[0].src,
  },
  {
    id: 's2',
    title: 'Little Stars ♡',
    artist: 'Our Universe Soundtrack',
    note: 'A gentle melody to remember every small moment.',
    url: SOFT_SONGS[1].src,
  },
];

interface OurLittleLibraryProps {
  onClose: () => void;
}

type LibraryView = 'album' | 'favorites' | 'toc' | 'songs' | 'add';

export function OurLittleLibrary({ onClose }: OurLittleLibraryProps) {
  const [photos, setPhotos] = useState<AlbumPhoto[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PHOTOS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PHOTOS;
  });

  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BOOKMARKS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [bookOpened, setBookOpened] = useState(false);
  const [openingAnim, setOpeningAnim] = useState(false);
  const [view, setView] = useState<LibraryView>('album');
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<AlbumPhoto | null>(null);

  // Persistent ambient audio bar inside Our Little Library
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [songIdx, setSongIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);

  // Add photo form state
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newChapter, setNewChapter] = useState('New Memories');
  const [newFileSrc, setNewFileSrc] = useState<string | null>(null);

  useEffect(() => {
    const audio = new Audio(DEFAULT_SONGS[0].url);
    audio.loop = true;
    audio.volume = volume;
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.src = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const togglePlay = (targetIdx?: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (targetIdx !== undefined && targetIdx !== songIdx) {
      setSongIdx(targetIdx);
      audio.src = DEFAULT_SONGS[targetIdx].url;
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      return;
    }
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const spreads = useMemo(() => {
    const list: [AlbumPhoto[], AlbumPhoto[]][] = [];
    for (let i = 0; i < photos.length; i += 2) {
      const left = photos[i] ? [photos[i]] : [];
      const right = photos[i + 1] ? [photos[i + 1]] : [];
      list.push([left, right]);
    }
    return list.length ? list : [[[], []] as [AlbumPhoto[], AlbumPhoto[]]];
  }, [photos]);

  const handleOpenAlbum = () => {
    setOpeningAnim(true);
    window.setTimeout(() => {
      setOpeningAnim(false);
      setBookOpened(true);
    }, 620);
  };

  const turnSpread = (dir: 'next' | 'prev') => {
    const nextIdx =
      dir === 'next'
        ? Math.min(spreads.length - 1, spreadIndex + 1)
        : Math.max(0, spreadIndex - 1);
    if (nextIdx === spreadIndex) return;
    setFlipDir(dir);
    window.setTimeout(() => {
      setSpreadIndex(nextIdx);
      setFlipDir(null);
    }, 420);
  };

  const toggleFav = (id: string) => {
    const next = photos.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p));
    setPhotos(next);
    try {
      localStorage.setItem(STORAGE_PHOTOS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleBookmark = (idx: number) => {
    const next = bookmarks.includes(idx)
      ? bookmarks.filter((b) => b !== idx)
      : [...bookmarks, idx];
    setBookmarks(next);
    try {
      localStorage.setItem(STORAGE_BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newFileSrc) return;
    const item: AlbumPhoto = {
      id: `custom-${Date.now()}`,
      src: newFileSrc,
      title: newTitle.trim(),
      caption: newCaption.trim(),
      chapter: newChapter.trim() || 'Our Memories',
    };
    const next = [...photos, item];
    setPhotos(next);
    try {
      localStorage.setItem(STORAGE_PHOTOS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewTitle('');
    setNewCaption('');
    setNewFileSrc(null);
    setView('album');
    setBookOpened(true);
    setSpreadIndex(Math.floor((next.length - 1) / 2));
  };

  const currentSpread = spreads[Math.min(spreadIndex, spreads.length - 1)] ?? [[], []];
  const favPhotos = photos.filter((p) => p.favorite);

  return (
    <div className="universe-root">
      <div className="lib-root" role="region" aria-label="Our Little Library">
        <div className="lib-ambient" aria-hidden="true">
          <span className="lib-candle" style={{ left: '12%', bottom: '12%' }} />
          <span className="lib-candle" style={{ right: '14%', bottom: '18%', animationDelay: '-1.5s' }} />
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="lib-sparkle"
              style={{
                left: `${(i * 7.3) % 96}%`,
                top: `${(i * 11.7) % 88}%`,
                animationDuration: `${3 + (i % 4)}s`,
                animationDelay: `${-i * 0.6}s`,
              }}
            />
          ))}
        </div>

        <header className="lib-top">
          <div className="lib-top-left">
            <button type="button" className="lib-btn" onClick={onClose}>
              ← Doors
            </button>
            <span className="lib-brand">❀ Our Little Library</span>
          </div>

          <div className="lib-top-center">
            <button
              type="button"
              className={`lib-btn ${view === 'album' ? 'active' : ''}`}
              onClick={() => setView('album')}
            >
              Album
            </button>
            <button
              type="button"
              className={`lib-btn ${view === 'toc' ? 'active' : ''}`}
              onClick={() => setView('toc')}
            >
              Contents
            </button>
            <button
              type="button"
              className={`lib-btn ${view === 'favorites' ? 'active' : ''}`}
              onClick={() => setView('favorites')}
            >
              Favourites ({favPhotos.length})
            </button>
            <button
              type="button"
              className={`lib-btn ${view === 'songs' ? 'active' : ''}`}
              onClick={() => setView('songs')}
            >
              Songs
            </button>
            <button
              type="button"
              className={`lib-btn ${view === 'add' ? 'active' : ''}`}
              onClick={() => setView('add')}
            >
              + Add Photo
            </button>
          </div>

          <div className="lib-top-right">
            <div className="lib-audio-bar">
              <button
                type="button"
                className="lib-btn"
                aria-label={playing ? 'Pause album music' : 'Play album music'}
                onClick={() => togglePlay()}
              >
                {playing ? '❚❚' : '▶'}
              </button>
              <span className="lib-audio-title">{DEFAULT_SONGS[songIdx].title}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                aria-label="Volume"
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </div>
          </div>
        </header>

        <div className="lib-stage">
          <div className="lib-table-glow" aria-hidden="true" />

          {view === 'album' && !bookOpened && (
            <div className={`lib-closed-wrap ${openingAnim ? 'opening' : ''}`}>
              <button
                type="button"
                className={`lib-book-closed ${openingAnim ? 'opening' : ''}`}
                onClick={handleOpenAlbum}
                aria-label="Open Our 3D Photo Album"
              >
                <div className="lib-spine-closed" />
                <div className="lib-pages-edge" />
                <div className="lib-open-glow" />
                <div className="lib-cover-front">
                  <div className="lib-cover-border">
                    <span className="lib-cover-heart">❀</span>
                    <div className="lib-cover-title">Our Photo Album</div>
                    <div className="lib-cover-sub">Memories &amp; melodies kept together</div>
                    <span className="lib-cover-cta">Open the album →</span>
                  </div>
                </div>
              </button>
            </div>
          )}

          {view === 'album' && bookOpened && (
            <div className="lib-album-shell">
              <div className="lib-book-viewport">
                <div className="lib-book-spread">
                  <div className="lib-spine-center" aria-hidden="true" />

                  {[0, 1].map((side) => {
                    const pagePhotos = currentSpread[side];
                    const pageNum = spreadIndex * 2 + side + 1;
                    const isMarked = bookmarks.includes(spreadIndex);
                    return (
                      <section
                        key={side}
                        className={`lib-page ${side === 0 ? 'lib-page-left' : 'lib-page-right'}`}
                      >
                        <div className="lib-page-frame" aria-hidden="true" />
                        <div className="lib-page-head">
                          <span className="lib-page-heading">
                            {pagePhotos[0]?.chapter ?? 'Our Keepsakes'}
                          </span>
                          <span className="lib-page-decor">✦ ♡ ✦</span>
                        </div>
                        <div className="lib-page-body">
                          <div className="lib-layout lib-layout-hero">
                            {pagePhotos.map((photo) => (
                              <div key={photo.id} className="lib-photo-card">
                                <button
                                  type="button"
                                  className={`lib-fav-pill ${photo.favorite ? 'on' : ''}`}
                                  aria-label={`Favourite ${photo.title}`}
                                  onClick={() => toggleFav(photo.id)}
                                >
                                  {photo.favorite ? '♥' : '♡'}
                                </button>
                                <div
                                  className="lib-photo-img-wrap"
                                  onClick={() => setZoomPhoto(photo)}
                                  style={{ cursor: 'zoom-in' }}
                                >
                                  <img src={photo.src} alt={photo.title} />
                                </div>
                                <div className="lib-photo-meta">
                                  <div className="lib-photo-title">{photo.title}</div>
                                  <div className="lib-photo-cap">{photo.caption}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="lib-page-foot">
                          <span>Page {pageNum}</span>
                          {side === 1 && (
                            <button
                              type="button"
                              className={`lib-bm-btn ${isMarked ? 'on' : ''}`}
                              onClick={() => toggleBookmark(spreadIndex)}
                            >
                              {isMarked ? '★ Bookmarked' : '☆ Bookmark'}
                            </button>
                          )}
                        </div>
                      </section>
                    );
                  })}

                  {flipDir && (
                    <div className={`lib-flip-sheet dir-${flipDir} go`} aria-hidden="true">
                      <div className="lib-flip-face" />
                      <div className="lib-flip-face lib-flip-back" />
                    </div>
                  )}
                </div>
              </div>

              <div className="lib-controls">
                <button
                  type="button"
                  className="lib-btn"
                  disabled={spreadIndex === 0}
                  onClick={() => turnSpread('prev')}
                >
                  ← Previous
                </button>
                <span className="lib-page-ind">
                  Spread {spreadIndex + 1} / {spreads.length}
                </span>
                <button
                  type="button"
                  className="lib-btn"
                  disabled={spreadIndex >= spreads.length - 1}
                  onClick={() => turnSpread('next')}
                >
                  Next →
                </button>
              </div>
            </div>
          )}

          {view === 'toc' && (
            <div className="lib-panel">
              <h3>Table of Contents</h3>
              <p className="sub">Jump straight to any spread in our keepsake album.</p>
              <div className="lib-grid-cards">
                {spreads.map(([left, right], idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="lib-mini-card"
                    onClick={() => {
                      setSpreadIndex(idx);
                      setBookOpened(true);
                      setView('album');
                    }}
                  >
                    {left[0] && <img src={left[0].src} alt={left[0].title} />}
                    <strong>
                      Spread {idx + 1}: {left[0]?.title ?? 'Page'}
                      {right[0] ? ` & ${right[0].title}` : ''}
                    </strong>
                    {bookmarks.includes(idx) && <small>★ Bookmarked</small>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {view === 'favorites' && (
            <div className="lib-panel">
              <h3>Favourite Moments</h3>
              <p className="sub">Every photo you marked with a ♥.</p>
              {favPhotos.length === 0 ? (
                <p className="sub">Click the heart on any album photo to save it here.</p>
              ) : (
                <div className="lib-grid-cards">
                  {favPhotos.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="lib-mini-card"
                      onClick={() => setZoomPhoto(p)}
                    >
                      <img src={p.src} alt={p.title} />
                      <strong>{p.title}</strong>
                      <small>{p.caption}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'songs' && (
            <div className="lib-panel">
              <h3>Our Songs Corner</h3>
              <p className="sub">Gentle melodies to play while turning the pages.</p>
              <div className="lib-song-list">
                {DEFAULT_SONGS.map((song, idx) => (
                  <div key={song.id} className="lib-song-card">
                    <div className="lib-song-art">♫</div>
                    <div className="lib-song-info">
                      <b>{song.title}</b>
                      <small>{song.artist}</small>
                      <small>{song.note}</small>
                      <div className="lib-song-links">
                        <button
                          type="button"
                          className="lib-btn"
                          onClick={() => togglePlay(idx)}
                        >
                          {playing && songIdx === idx ? 'Pause' : 'Play now'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === 'add' && (
            <div className="lib-panel">
              <h3>Add a Photo Memory</h3>
              <p className="sub">Upload a picture from your device to place inside our album.</p>
              <form onSubmit={handleAddMemory} className="flex flex-col gap-3 max-w-md">
                <input
                  className="lib-input"
                  type="text"
                  required
                  placeholder="Memory title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <input
                  className="lib-input"
                  type="text"
                  placeholder="Chapter name (e.g. Summer)"
                  value={newChapter}
                  onChange={(e) => setNewChapter(e.target.value)}
                />
                <input
                  className="lib-input"
                  type="text"
                  placeholder="Short caption"
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                />
                <input
                  className="lib-input"
                  type="file"
                  accept="image/*"
                  required
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setNewFileSrc(String(reader.result));
                    reader.readAsDataURL(file);
                  }}
                />
                <button type="submit" className="lib-btn active">
                  Save to Album
                </button>
              </form>
            </div>
          )}
        </div>

        {zoomPhoto && (
          <div
            className="lib-viewer"
            role="dialog"
            aria-modal="true"
            aria-label={zoomPhoto.title}
            onClick={() => setZoomPhoto(null)}
          >
            <div className="lib-viewer-top" onClick={(e) => e.stopPropagation()}>
              <strong>{zoomPhoto.title}</strong>
              <button type="button" className="lib-btn" onClick={() => setZoomPhoto(null)}>
                Close ✕
              </button>
            </div>
            <div className="lib-viewer-stage" onClick={(e) => e.stopPropagation()}>
              <img src={zoomPhoto.src} alt={zoomPhoto.title} />
            </div>
            <div className="lib-viewer-bot">{zoomPhoto.caption}</div>
          </div>
        )}
      </div>
    </div>
  );
}
