import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatWishDate, type GardenWish } from '../../utils/foreverStore';

interface WriteWishModalProps {
  open: boolean;
  name: string;
  wishes: GardenWish[];
  onSubmit: (body: string) => void;
  onView: (wish: GardenWish) => void;
  onChangeName: () => void;
  onClose: () => void;
}

export function WriteWishModal({
  open,
  name,
  wishes,
  onSubmit,
  onView,
  onChangeName,
  onClose,
}: WriteWishModalProps) {
  const [body, setBody] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const trimmed = body.trim();

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Write a wish"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="garden-dialog relative max-h-[90dvh] w-full max-w-md overflow-y-auto p-6">
        <button
          type="button"
          aria-label="Close wish modal"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-full hover:bg-black/5"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-2xl font-bold">Write a wish ♡</h2>
        <p className="mt-1 text-base opacity-75">
          It will hang on the tree for both of you to read.
        </p>

        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!trimmed) return;
            onSubmit(trimmed);
            setBody('');
          }}
        >
          <textarea
            autoFocus
            aria-label="Your wish"
            maxLength={400}
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="My wish for us…"
            className="font-hand w-full rounded-xl border border-[var(--scene-gold)] bg-white/70 p-3 text-2xl leading-snug text-[var(--scene-ink)] outline-none focus:ring-2 focus:ring-[var(--scene-rose)]"
          />
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-hand min-w-0 truncate text-xl">– {name}</span>
            <button
              type="button"
              className="shrink-0 underline underline-offset-2"
              onClick={onChangeName}
            >
              Change name
            </button>
          </div>
          <button
            type="submit"
            disabled={!trimmed}
            className="garden-primary-btn h-11 px-4 text-base"
          >
            Hang my wish on the tree
          </button>
        </form>

        {wishes.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-2 text-lg font-semibold">All wishes ({wishes.length})</h3>
            <ul className="grid max-h-44 gap-1.5 overflow-y-auto pr-1">
              {[...wishes].reverse().map((w) => (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => onView(w)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-white/60 px-3 py-1.5 text-left hover:bg-white/90"
                  >
                    <span className="font-hand truncate text-xl">{w.body}</span>
                    <span className="shrink-0 text-sm opacity-70">– {w.authorName}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

interface ViewWishModalProps {
  wish: GardenWish | null;
  onClose: () => void;
}

export function ViewWishModal({ wish, onClose }: ViewWishModalProps) {
  useEffect(() => {
    if (!wish) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wish, onClose]);

  if (!wish) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="A wish on the tree"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="garden-dialog relative w-full max-w-md bg-[var(--wish-paper)] p-6">
        <button
          type="button"
          aria-label="Close wish"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-full hover:bg-black/5"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-xl font-bold">A wish on the tree</h2>
        <p className="text-sm opacity-70">{formatWishDate(wish.createdAt)}</p>
        <p className="font-hand mt-4 max-h-[50dvh] overflow-y-auto whitespace-pre-wrap break-words text-3xl leading-snug">
          {wish.body}
        </p>
        <p className="font-hand mt-4 text-right text-2xl text-[var(--scene-rose)]">
          – {wish.authorName} ♡
        </p>
      </div>
    </div>
  );
}
