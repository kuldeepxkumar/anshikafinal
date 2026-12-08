import { useEffect, useState } from 'react';
import { UNIVERSE_CONFIG } from '../../data/universeConfig';

interface LoveLetterModalProps {
  open: boolean;
  onClose: () => void;
}

export function LoveLetterModal({ open, onClose }: LoveLetterModalProps) {
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    if (!open) {
      setTypedCount(0);
      return;
    }
    const text = UNIVERSE_CONFIG.letter;
    let count = 0;
    const id = window.setInterval(() => {
      count = Math.min(count + 2, text.length);
      setTypedCount(count);
      if (count >= text.length) window.clearInterval(id);
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const done = typedCount >= UNIVERSE_CONFIG.letter.length;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Love letter" onClick={onClose}>
      <div className="letter" onClick={(e) => e.stopPropagation()}>
        <div className="card">
          <h3 className="heading">My Love ♡</h3>
          <p className="body">
            {UNIVERSE_CONFIG.letter.slice(0, typedCount)}
            {!done && <span style={{ opacity: 0.6 }}>|</span>}
          </p>
          <p className={`sign ${done ? 'on' : ''}`}>A little piece of my heart, kept just for you.</p>
          <button type="button" className="close" onClick={onClose}>
            Close the letter
          </button>
        </div>
      </div>
    </div>
  );
}
