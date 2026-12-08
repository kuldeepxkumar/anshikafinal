import { useEffect } from 'react';
import { UNIVERSE_CONFIG } from '../../data/universeConfig';

interface QuoteModalProps {
  open: boolean;
  quoteIndex: number;
  onNext: () => void;
  onClose: () => void;
}

export function QuoteModal({ open, quoteIndex, onNext, onClose }: QuoteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const quote = UNIVERSE_CONFIG.quotes[quoteIndex % UNIVERSE_CONFIG.quotes.length];

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Love quote" onClick={onClose}>
      <div className="quote glass" onClick={(e) => e.stopPropagation()}>
        <p>“{quote}”</p>
        <div className="row">
          <button type="button" className="pill" onClick={onNext}>
            Another quote
          </button>
          <button type="button" className="pill plain" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
