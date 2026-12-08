import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Trash2, X } from 'lucide-react';
import {
  MAX_PHOTOS_PER_ENTRY,
  downscalePhoto,
  entriesForDate,
  formatLongDate,
  isOwnEntry,
  shiftIsoDate,
  type DiaryEntry,
  type DiaryPhoto,
} from '../../utils/foreverStore';

interface DiaryEditorProps {
  date: string;
  mine: DiaryEntry | undefined;
  name: string;
  onSave: (input: {
    authorName: string;
    entryDate: string;
    body: string;
    photoPaths: string[];
  }) => Promise<void>;
  onUpload: (blob: Blob) => Promise<DiaryPhoto>;
  onChangeName: () => void;
  onNotify: (msg: string) => void;
}

function DiaryEditor({
  date,
  mine,
  name,
  onSave,
  onUpload,
  onChangeName,
  onNotify,
}: DiaryEditorProps) {
  const [body, setBody] = useState(mine?.body ?? '');
  const [photos, setPhotos] = useState<DiaryPhoto[]>(mine?.photos ?? []);
  const [busy, setBusy] = useState<'photo' | 'save' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const dirty =
    body !== (mine?.body ?? '') ||
    photos.map((p) => p.path).join() !== (mine?.photos ?? []).map((p) => p.path).join();

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, MAX_PHOTOS_PER_ENTRY - photos.length);
    if (!picked.length) return;
    setBusy('photo');
    try {
      for (const file of picked) {
        const scaled = await downscalePhoto(file);
        const uploaded = await onUpload(scaled);
        setPhotos((prev) => [...prev, uploaded].slice(0, MAX_PHOTOS_PER_ENTRY));
      }
    } catch {
      onNotify('That photo could not be added. Please try another.');
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async () => {
    setBusy('save');
    try {
      await onSave({
        authorName: name,
        entryDate: date,
        body,
        photoPaths: photos.map((p) => p.path),
      });
      onNotify(mine ? 'Your page was updated' : 'Your page was saved');
    } catch {
      onNotify('The page could not be saved. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <h3 className="text-xl font-semibold">{mine ? 'Edit your page' : "Write today's chapter"}</h3>
      <textarea
        aria-label="Your diary entry"
        value={body}
        maxLength={6000}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Dear diary…"
        className="lined font-hand min-h-36 w-full flex-1 resize-none rounded-md bg-transparent px-1 text-2xl text-[var(--scene-ink)] outline-none focus:ring-2 focus:ring-[var(--scene-rose)]"
      />

      <div className="flex flex-wrap items-center gap-2">
        {photos.map((photo) => (
          <div
            key={photo.path}
            className="relative h-20 w-20 overflow-hidden rounded-md border border-[var(--scene-gold)] bg-black/5"
          >
            <img src={photo.url} alt="Attached memory" className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => setPhotos((prev) => prev.filter((p) => p.path !== photo.path))}
              className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/65 text-white"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}

        {photos.length < MAX_PHOTOS_PER_ENTRY && (
          <label className="flex h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-[var(--scene-gold)] px-3 text-xs font-semibold hover:bg-black/5">
            <ImagePlus className="size-4" />
            <span>{busy === 'photo' ? 'Adding…' : 'Add photo'}</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => void handleFiles(e.target.files)}
            />
          </label>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-hand text-xl">– {name}</span>
          <button
            type="button"
            className="underline underline-offset-2 opacity-75 hover:opacity-100"
            onClick={onChangeName}
          >
            Change name
          </button>
        </div>
        <button
          type="button"
          disabled={(!dirty && Boolean(mine)) || (!body.trim() && photos.length === 0) || busy !== null}
          onClick={() => void handleSave()}
          className="garden-primary-btn px-5 py-2 text-base"
        >
          {busy === 'save' ? 'Saving…' : mine ? 'Update page' : 'Save page'}
        </button>
      </div>
    </div>
  );
}

interface DiaryBookModalProps {
  date: string;
  entries: DiaryEntry[];
  name: string;
  onDate: (isoDate: string) => void;
  onClose: () => void;
  onChangeName: () => void;
  onSave: (input: {
    authorName: string;
    entryDate: string;
    body: string;
    photoPaths: string[];
  }) => Promise<void>;
  onUpload: (blob: Blob) => Promise<DiaryPhoto>;
  onNotify: (msg: string) => void;
}

export function DiaryBookModal({
  date,
  entries,
  name,
  onDate,
  onClose,
  onChangeName,
  onSave,
  onUpload,
  onNotify,
}: DiaryBookModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dayEntries = entriesForDate(entries, date);
  const mine = dayEntries.find((entry) => isOwnEntry(entry, name));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Our Daily Chapters"
      className="fixed inset-0 z-40 grid place-items-center bg-black/65 p-2 backdrop-blur-sm sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative h-[min(92dvh,42rem)] w-[min(96vw,62rem)] rounded-lg bg-[var(--fg-leather-deep)] p-1.5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:p-2.5">
        <div className="grid h-full grid-rows-[auto_minmax(0,1fr)] overflow-y-auto rounded-md md:grid-cols-2 md:grid-rows-1 md:overflow-hidden">
          <section className="book-paper-left flex min-h-0 flex-col gap-3 p-4 sm:p-6 md:overflow-y-auto">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1">
              <button
                type="button"
                className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-black/5"
                aria-label="Previous day"
                onClick={() => onDate(shiftIsoDate(date, -1))}
              >
                <ChevronLeft className="size-5" />
              </button>
              <h2 className="truncate text-center text-xl font-bold sm:text-2xl">
                {formatLongDate(date)}
              </h2>
              <button
                type="button"
                className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-black/5"
                aria-label="Next day"
                onClick={() => onDate(shiftIsoDate(date, 1))}
              >
                <ChevronRight className="size-5" />
              </button>
            </div>

            <label className="mx-auto flex items-center gap-2 text-sm opacity-75">
              Go to date
              <input
                type="date"
                value={date}
                onChange={(e) => e.target.value && onDate(e.target.value)}
                className="rounded-md border border-[var(--scene-gold)] bg-white/70 px-2 py-1 text-base text-[var(--scene-ink)]"
              />
            </label>

            {dayEntries.length === 0 ? (
              <p className="mt-6 text-center text-lg italic opacity-70">
                No memories written for this day yet.
              </p>
            ) : (
              dayEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="border-t border-[var(--scene-gold)]/60 pt-3"
                >
                  {entry.body && (
                    <p className="font-hand whitespace-pre-wrap break-words text-2xl leading-snug">
                      {entry.body}
                    </p>
                  )}
                  {entry.photos.length > 0 && (
                    <div
                      className={`mt-2 grid gap-2 ${entry.photos.length > 1 ? 'grid-cols-2' : ''}`}
                    >
                      {entry.photos.map((photo) => (
                        <img
                          key={photo.path}
                          src={photo.url}
                          alt={`Memory shared by ${entry.authorName}`}
                          className="max-h-64 w-full rounded-md bg-black/5 object-contain"
                        />
                      ))}
                    </div>
                  )}
                  <p className="font-hand mt-1 text-right text-2xl text-[var(--scene-rose)]">
                    – {entry.authorName} ♡
                    {isOwnEntry(entry, name) && (
                      <span className="font-display ml-2 text-sm opacity-70">(yours)</span>
                    )}
                  </p>
                </article>
              ))
            )}
          </section>

          <section className="book-paper flex min-h-0 flex-col p-4 sm:p-6 md:overflow-y-auto">
            <DiaryEditor
              key={`${date}:${mine?.id ?? 'new'}:${mine?.updatedAt ?? ''}:${name}`}
              date={date}
              mine={mine}
              name={name}
              onSave={onSave}
              onUpload={onUpload}
              onChangeName={onChangeName}
              onNotify={onNotify}
            />
          </section>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close diary"
          className="absolute -top-2 right-0 z-10 grid size-10 place-items-center rounded-full border-2 border-[var(--scene-gold)] bg-[var(--scene-book)] text-[var(--scene-paper)] shadow-lg sm:-right-3 sm:-top-3"
        >
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}
