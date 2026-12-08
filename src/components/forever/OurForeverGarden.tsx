import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Calendar, Music, Volume2, VolumeX } from 'lucide-react';
import { UNIVERSE_ASSETS } from '../../data/universeConfig';
import { ForeverGardenAudio } from '../../utils/foreverAudio';
import {
  GARDEN_NAME_KEY,
  foreverGardenStore,
  latestWishes,
  markedDates,
  todayIso,
  upsertDiaryEntryList,
  type DiaryEntry,
  type GardenWish,
} from '../../utils/foreverStore';
import { GardenPetalsOverlay } from './GardenPetalsOverlay';
import { GardenCalendar } from './GardenCalendar';
import { ViewWishModal, WriteWishModal } from './WishModals';
import { NamePromptModal } from './NamePromptModal';
import { DiaryBookModal } from './DiaryBookModal';

interface OurForeverGardenProps {
  onBackToUniverse: () => void;
}

export function OurForeverGarden({ onBackToUniverse }: OurForeverGardenProps) {
  const [wishes, setWishes] = useState<GardenWish[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [name, setName] = useState('');
  const [namePrompt, setNamePrompt] = useState<{ then: (() => void) | null } | null>(null);
  const [view, setView] = useState<'garden' | 'temple'>('garden');
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [viewingWish, setViewingWish] = useState<GardenWish | null>(null);
  const [diaryDate, setDiaryDate] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 760 : true
  );
  const [toast, setToast] = useState<string | null>(null);

  const audioRef = useRef<ForeverGardenAudio | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const loaded = foreverGardenStore.load();
    setWishes(loaded.wishes);
    setEntries(loaded.entries);
    try {
      setName(window.localStorage.getItem(GARDEN_NAME_KEY) ?? '');
    } catch {
      // ignore storage errors
    }

    return () => {
      audioRef.current?.dispose();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setTemple(view === 'temple');
  }, [view]);

  const requireName = useCallback(
    (then: () => void) => {
      if (name) {
        then();
      } else {
        setNamePrompt({ then });
      }
    },
    [name]
  );

  const toggleSound = () => {
    const next = !soundOn;
    if (!audioRef.current) audioRef.current = new ForeverGardenAudio();
    if (next) {
      audioRef.current.start();
      audioRef.current.setTemple(view === 'temple');
    } else {
      audioRef.current.stop();
    }
    setSoundOn(next);
  };

  const openDiaryForDate = useCallback(
    (isoDate: string) => {
      setSelectedDate(isoDate);
      requireName(() => setDiaryDate(isoDate));
    },
    [requireName]
  );

  const openWishModal = useCallback(() => {
    requireName(() => setWishModalOpen(true));
  }, [requireName]);

  const handleAddWish = (body: string) => {
    const created = foreverGardenStore.addWish(name, body);
    setWishes((prev) => [...prev, created]);
    setWishModalOpen(false);
    notify('Your wish is on its way to the tree');
  };

  const handleSaveDiary = useCallback(
    async (input: {
      authorName: string;
      entryDate: string;
      body: string;
      photoPaths: string[];
    }) => {
      const saved = foreverGardenStore.saveEntry(input);
      setEntries((prev) => upsertDiaryEntryList(prev, saved));
    },
    []
  );

  const visibleTreeWishes = useMemo(() => latestWishes(wishes), [wishes]);
  const marked = useMemo(() => markedDates(entries), [entries]);
  const modalActive =
    wishModalOpen || viewingWish !== null || diaryDate !== null || namePrompt !== null;

  return (
    <main className="forever-garden-root fixed inset-0 overflow-hidden" data-scene-ready="">
      <h1 className="sr-only">Our Forever</h1>

      {/* Garden / Temple photographic scene + falling petals & gentle hover FX */}
      <div
        ref={sceneRef}
        className={`natural-scene ${view === 'garden' ? 'pink-garden' : 'quiet-temple'}`}
      >
        <img
          ref={photoRef}
          className="natural-photo"
          src={view === 'garden' ? UNIVERSE_ASSETS.foreverGarden : UNIVERSE_ASSETS.foreverTemple}
          alt={
            view === 'garden'
              ? 'Pink blossom tree, glowing lanterns, sunset lake and a crimson diary'
              : 'Cherry blossom branches in daylight'
          }
        />
        <div className="natural-shade" />

        <header className="natural-heading">
          <p>{view === 'garden' ? 'A PLACE FOR THE TWO OF US' : 'OUR QUIET CORNER'}</p>
          <h2>{view === 'garden' ? 'Our Forever' : 'Temple'}</h2>
        </header>

        {view === 'garden' && (
          <div className="natural-wishes">
            {visibleTreeWishes.map((wish) => (
              <button
                key={wish.id}
                type="button"
                className="natural-wish"
                onClick={() => setViewingWish(wish)}
                aria-label={`Read wish by ${wish.authorName}`}
              >
                <span className="wish-body">{wish.body}</span>
                <span className="wish-author">— {wish.authorName}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <GardenPetalsOverlay sceneRef={sceneRef} photoRef={photoRef} view={view} />

      {/* Back to main Our Little Universe site */}
      {view === 'garden' && !modalActive && (
        <button
          type="button"
          className="garden-back-universe"
          onClick={onBackToUniverse}
        >
          <ArrowLeft className="size-4" /> Back to the doors
        </button>
      )}

      {/* Primary garden interactive labels */}
      {view === 'garden' && !modalActive && (
        <>
          <button
            type="button"
            className="garden-label garden-label-gold absolute z-10"
            onClick={openWishModal}
          >
            <span aria-hidden="true">✎</span> Write a Wish <span aria-hidden="true">›</span>
          </button>

          <button
            type="button"
            className="garden-label garden-label-temple absolute z-10"
            onClick={() => setView('temple')}
          >
            GO TO TEMPLE <span aria-hidden="true">→</span>
          </button>

          <button
            type="button"
            className="garden-label garden-label-diary absolute z-10"
            onClick={() => openDiaryForDate(selectedDate ?? todayIso())}
          >
            <span aria-hidden="true">♧</span> Open Diary <span aria-hidden="true">›</span>
          </button>
        </>
      )}

      {/* Floating Calendar */}
      {view === 'garden' && (
        <div className="scene-calendar absolute z-20 flex flex-col items-end gap-2">
          {calendarOpen ? (
            <>
              <GardenCalendar
                selected={selectedDate}
                marked={marked}
                onSelect={openDiaryForDate}
              />
              <div className="md:hidden">
                <button
                  type="button"
                  className="garden-pill-btn h-8 px-3 text-sm"
                  onClick={() => setCalendarOpen(false)}
                >
                  Hide calendar
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              className="garden-pill-btn"
              onClick={() => setCalendarOpen(true)}
            >
              <Calendar className="size-5" /> Calendar
            </button>
          )}
        </div>
      )}

      {/* Sound & Name pill controls */}
      <div className="scene-sound absolute z-20 flex max-w-[calc(100vw-1.5rem)] items-center gap-2">
        <button
          type="button"
          className="garden-pill-btn"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          <Music className="size-4" />
          <span>{soundOn ? 'ON' : 'OFF'}</span>
          {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </button>

        {name && view === 'garden' && (
          <button
            type="button"
            className="garden-pill-btn min-w-0"
            onClick={() => setNamePrompt({ then: null })}
            title="Change your name"
          >
            <span className="truncate">{name} ♡</span>
          </button>
        )}
      </div>

      {/* Temple return button */}
      {view === 'temple' && (
        <button
          type="button"
          className="garden-label garden-label-return absolute z-20"
          onClick={() => setView('garden')}
        >
          <ArrowLeft className="size-5" /> BACK TO GARDEN
        </button>
      )}

      {/* Modals */}
      <WriteWishModal
        open={wishModalOpen}
        name={name}
        wishes={wishes}
        onSubmit={handleAddWish}
        onView={(w) => setViewingWish(w)}
        onChangeName={() => setNamePrompt({ then: null })}
        onClose={() => setWishModalOpen(false)}
      />

      <ViewWishModal wish={viewingWish} onClose={() => setViewingWish(null)} />

      {diaryDate && (
        <DiaryBookModal
          date={diaryDate}
          entries={entries}
          name={name}
          onDate={(nextDate) => {
            setDiaryDate(nextDate);
            setSelectedDate(nextDate);
          }}
          onClose={() => setDiaryDate(null)}
          onChangeName={() => setNamePrompt({ then: null })}
          onSave={handleSaveDiary}
          onUpload={(blob) => foreverGardenStore.uploadPhoto(blob)}
          onNotify={notify}
        />
      )}

      <NamePromptModal
        open={namePrompt !== null}
        current={name}
        onClose={() => setNamePrompt(null)}
        onSave={(nextName) => {
          try {
            window.localStorage.setItem(GARDEN_NAME_KEY, nextName);
          } catch {
            // ignore
          }
          setName(nextName);
          const nextAction = namePrompt?.then;
          setNamePrompt(null);
          nextAction?.();
        }}
      />

      {toast && (
        <div className="garden-toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
