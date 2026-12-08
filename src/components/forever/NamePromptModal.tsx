import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface NamePromptModalProps {
  open: boolean;
  current: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function NamePromptModal({ open, current, onSave, onClose }: NamePromptModalProps) {
  const [name, setName] = useState(current);

  useEffect(() => {
    setName(current);
  }, [current, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const trimmed = name.trim();
  const valid = trimmed.length > 0 && !/[%_\\]/.test(trimmed);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="What is your name?"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="garden-dialog relative w-full max-w-md p-6">
        <button
          type="button"
          aria-label="Close name prompt"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-full hover:bg-black/5"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-2xl font-bold">What is your name?</h2>
        <p className="mt-1 text-base opacity-75">
          It is written under your wishes and diary pages. Use the same name each time.
        </p>

        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onSave(trimmed);
          }}
        >
          <input
            autoFocus
            aria-label="Your name"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="h-11 rounded-xl border border-[var(--scene-gold)] bg-white/75 px-3 text-lg text-[var(--scene-ink)] outline-none focus:ring-2 focus:ring-[var(--scene-rose)]"
          />
          <button type="submit" disabled={!valid} className="garden-primary-btn h-11 px-4 text-base">
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
