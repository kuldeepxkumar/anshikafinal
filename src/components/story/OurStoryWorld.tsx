import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  ExternalLink,
  Heart,
  Italic,
  KeyRound,
  Music,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { UNIVERSE_ASSETS } from '../../data/universeConfig';
import {
  clampPage,
  deleteStoryEntry,
  emptyStoryDraft,
  loadStoryEntries,
  paginateLetter,
  upsertStoryEntry,
  validateStoryInput,
  type StoryDraftInput,
  type StoryEntry,
  type StoryKind,
} from '../../utils/storyStore';

function FormattedText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return <em key={idx}>{part.slice(1, -1)}</em>;
        }
        return part;
      })}
    </>
  );
}

interface OurStoryWorldProps {
  onClose: () => void;
}

export function OurStoryWorld({ onClose }: OurStoryWorldProps) {
  const [passInput, setPassInput] = useState('');
  const [unlockedKey, setUnlockedKey] = useState('');
  const [entries, setEntries] = useState<StoryEntry[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [liftingBook, setLiftingBook] = useState<StoryKind | null>(null);
  const [closingBook, setClosingBook] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<StoryKind>('letter');
  const [pageIdx, setPageIdx] = useState(0);
  const [turnDir, setTurnDir] = useState(0);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [editorDraft, setEditorDraft] = useState<StoryDraftInput | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StoryEntry | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passInput.trim();
    if (!trimmed) {
      setErrorMsg('Not quite, love. Try your key again.');
      return;
    }
    setUnlockedKey(trimmed);
    setEntries(loadStoryEntries(trimmed));
    setPassInput('');
    setErrorMsg('');
  };

  const openBook = (kind: StoryKind) => {
    setActiveBook(kind);
    setPageIdx(0);
    setSearchQuery('');
    setDateFilter('');
    setEnvelopeOpen(false);
    setStatusMsg('');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBookOpen(true);
    } else {
      setLiftingBook(kind);
      window.setTimeout(() => {
        setLiftingBook(null);
        setBookOpen(true);
      }, 460);
    }
  };

  const closeToShelf = () => {
    setClosingBook(true);
    window.setTimeout(() => {
      setClosingBook(false);
      setBookOpen(false);
    }, 320);
  };

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (e.kind !== activeBook) return false;
      if (dateFilter && !e.created_at.startsWith(dateFilter)) return false;
      if (q) {
        const hay = `${e.title} ${e.contributor} ${e.artist} ${e.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return list.flatMap((entry) =>
      activeBook === 'letter'
        ? paginateLetter(entry.content).map((text, part) => ({ entry, text, part }))
        : [{ entry, text: entry.content, part: 0 }]
    );
  }, [entries, activeBook, searchQuery, dateFilter]);

  const currentPageIndex = clampPage(pageIdx, filteredPages.length);
  const currentPage = filteredPages[currentPageIndex];

  const turnPage = (next: number) => {
    setTurnDir(next > currentPageIndex ? 1 : -1);
    setEnvelopeOpen(false);
    setPageIdx(clampPage(next, filteredPages.length));
  };

  const wrapSelection = (marker: '**' | '*') => {
    if (!editorDraft) return;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? editorDraft.content.length;
    const end = el?.selectionEnd ?? start;
    const next =
      editorDraft.content.slice(0, start) +
      marker +
      editorDraft.content.slice(start, end) +
      marker +
      editorDraft.content.slice(end);
    setEditorDraft({ ...editorDraft, content: next });
  };

  const saveDraft = (status: 'published' | 'draft') => {
    if (!editorDraft) return;
    const candidate = { ...editorDraft, status };
    const validationErr = validateStoryInput(candidate);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    const nextEntries = upsertStoryEntry(unlockedKey, candidate);
    setEntries(nextEntries);
    setEditorDraft(null);
    setPreviewMode(false);
    setErrorMsg('');
    setStatusMsg('Your memory is safely tucked away.');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const nextEntries = deleteStoryEntry(unlockedKey, deleteTarget.id);
    setEntries(nextEntries);
    setDeleteTarget(null);
    setStatusMsg('Memory removed.');
  };

  return (
    <section
      className={`story-world ${unlockedKey ? 'entered' : ''}`}
      aria-label="Our shared library"
    >
      <img
        className="story-room"
        src={UNIVERSE_ASSETS.storyLibraryRoom}
        width={1792}
        height={1008}
        alt="A candlelit library with walnut shelves, blush curtains and flowers"
      />
      <div className="story-vignette" />
      <div className="story-petals" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${i * 8.4}%`,
              animationDelay: `-${i * 1.6}s`,
              animationDuration: `${14 + (i % 5)}s`,
            }}
          />
        ))}
      </div>

      <header className="story-header">
        <button type="button" onClick={onClose} className="story-button subtle">
          <ArrowLeft size={16} /> Back to our universe
        </button>
        <span>
          OUR STORY <Heart size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
        </span>
        <span className="story-header-note">A LITTLE WORLD, JUST FOR US</span>
      </header>

      {!unlockedKey ? (
        <div className="story-gate">
          <div className="gate-ornament">✧</div>
          <p className="story-eyebrow">SOME PLACES BELONG ONLY TO US</p>
          <h1>Our Story</h1>
          <p className="story-subtitle">
            Every word, every melody.
            <br />A little piece of forever.
          </p>
          <form onSubmit={handleUnlock}>
            <div className="story-password">
              <KeyRound size={17} />
              <input
                aria-label="Story password"
                type="password"
                placeholder="The key to our little world"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                required
              />
              <button type="submit" className="story-button gold">
                Enter <ArrowRight size={16} />
              </button>
            </div>
          </form>
          {errorMsg && (
            <p className="story-error" role="alert">
              {errorMsg}
            </p>
          )}
          <p className="gate-footnote">A door to the things we never want to forget.</p>
        </div>
      ) : !bookOpen ? (
        <main className="story-shelf">
          <p className="story-eyebrow">TWO VOLUMES, KEPT BY CANDLELIGHT</p>
          <h1>Choose a volume to open</h1>
          <div className="shelf-books">
            <button
              type="button"
              className={`leather-book letters ${liftingBook === 'letter' ? 'lifting' : ''}`}
              onClick={() => openBook('letter')}
            >
              <span className="book-frame">
                <BookOpen size={28} strokeWidth={1.3} />
                <span className="book-eyebrow">VOLUME I</span>
                <strong>Our Letters</strong>
                <small>Sealed envelopes &amp; handwritten thoughts</small>
              </span>
            </button>

            <button
              type="button"
              className={`leather-book songs ${liftingBook === 'song' ? 'lifting' : ''}`}
              onClick={() => openBook('song')}
            >
              <span className="book-frame">
                <Music size={28} strokeWidth={1.3} />
                <span className="book-eyebrow">VOLUME II</span>
                <strong>Our Melodies</strong>
                <small>Songs that hold a piece of us</small>
              </span>
            </button>
          </div>
          <p className="shared-notice">
            One shared collection. Anyone with the key can write and revisit every memory.
          </p>
        </main>
      ) : (
        <main className={`story-reader ${closingBook ? 'closing' : ''}`}>
          <div className="reader-controls">
            <button type="button" className="story-button" onClick={closeToShelf}>
              <ArrowLeft size={15} /> Bookshelf
            </button>
            <div className="reader-filters">
              <label className="search-field">
                <Search size={14} />
                <input
                  type="search"
                  placeholder="Search memories…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPageIdx(0);
                  }}
                />
              </label>
              <input
                type="date"
                aria-label="Filter by date"
                className="date-field"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPageIdx(0);
                }}
              />
            </div>
            <button
              type="button"
              className="story-button gold"
              onClick={() => {
                setEditorDraft(emptyStoryDraft(activeBook));
                setPreviewMode(false);
                setErrorMsg('');
              }}
            >
              <Plus size={15} /> {activeBook === 'letter' ? 'Write a letter' : 'Add a song'}
            </button>
          </div>

          <div className="open-book">
            <article className="paper-page page-left">
              <span className="page-eyebrow">
                {activeBook === 'letter' ? 'VOLUME I · LETTERS' : 'VOLUME II · MELODIES'}
              </span>
              {currentPage ? (
                <div className="page-cover-content">
                  <h2>{currentPage.entry.title}</h2>
                  {activeBook === 'letter' && (
                    <button
                      type="button"
                      className={`wax-envelope ${envelopeOpen ? 'unsealed' : ''}`}
                      onClick={() => setEnvelopeOpen(true)}
                      aria-label="Open letter envelope"
                    >
                      <span className="envelope-flap" />
                      <span className="wax-seal">♡</span>
                      <span>{envelopeOpen ? 'A little piece of my heart' : 'Break the seal, love'}</span>
                    </button>
                  )}
                  <p className="page-author">
                    {activeBook === 'song'
                      ? currentPage.entry.artist
                      : `With love, ${currentPage.entry.contributor}`}
                  </p>
                  <p className="page-date">
                    {new Date(currentPage.entry.created_at).toLocaleString('en-GB', {
                      dateStyle: 'long',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              ) : (
                <>
                  <div className="empty-ornament">
                    <Heart size={45} strokeWidth={1} />
                  </div>
                  <p>
                    Some feelings deserve a page of their own.
                    <br />
                    Write the first {activeBook === 'letter' ? 'letter' : 'song'} to begin our collection.
                  </p>
                  <button
                    type="button"
                    className="paper-button"
                    onClick={() => {
                      setEditorDraft(emptyStoryDraft(activeBook));
                      setPreviewMode(false);
                      setErrorMsg('');
                    }}
                  >
                    {activeBook === 'letter' ? 'Write our first letter' : 'Add our first song'}{' '}
                    <ArrowRight size={14} />
                  </button>
                </>
              )}
              <span className="page-corner">♡</span>
            </article>

            <article
              key={`${currentPage?.entry.id ?? 'empty'}-${currentPageIndex}-${turnDir}`}
              className={`paper-page page-right turn-${turnDir}`}
            >
              <span className="page-eyebrow">
                {currentPage?.entry.status === 'draft'
                  ? 'SHARED DRAFT · VISIBLE TO EVERYONE WITH THE KEY'
                  : activeBook === 'letter'
                    ? 'A LETTER, A LITTLE FOREVER'
                    : 'A MEMORY IN A MELODY'}
              </span>
              {currentPage ? (
                <>
                  <div
                    className={`letter-body ${activeBook === 'letter' && !envelopeOpen ? 'sealed' : ''}`}
                  >
                    <FormattedText
                      text={currentPage.text || 'A song for the moments words cannot hold.'}
                    />
                  </div>
                  {activeBook === 'letter' && !envelopeOpen && (
                    <p className="seal-prompt">Open the envelope to unfold this letter.</p>
                  )}
                  {activeBook === 'song' && currentPage.entry.listening_url && (
                    <a
                      className="paper-button"
                      href={currentPage.entry.listening_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Listen on{' '}
                      {currentPage.entry.listening_url.includes('spotify') ? 'Spotify' : 'YouTube'}{' '}
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <p className="page-author">
                    {activeBook === 'song'
                      ? `Added with love by ${currentPage.entry.contributor}`
                      : 'Forever tucked between these pages.'}
                  </p>
                  <div className="page-actions">
                    <button
                      type="button"
                      aria-label="Edit entry"
                      onClick={() => {
                        setEditorDraft({ ...currentPage.entry });
                        setPreviewMode(false);
                        setErrorMsg('');
                      }}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      aria-label="Delete entry"
                      onClick={() => setDeleteTarget(currentPage.entry)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3>
                    Our story is still
                    <br />
                    being written.
                  </h3>
                  <p className="empty-message">
                    No made-up letters. Just space for your real memories.
                  </p>
                </>
              )}
              <span className="page-number">{String(currentPageIndex + 1).padStart(2, '0')}</span>
            </article>
          </div>

          <div className="page-navigation">
            <button
              type="button"
              className="story-button"
              aria-label="Previous page"
              disabled={currentPageIndex === 0}
              onClick={() => turnPage(currentPageIndex - 1)}
            >
              <ArrowLeft size={16} />
            </button>
            <span>
              {filteredPages.length
                ? `${currentPageIndex + 1} / ${filteredPages.length}`
                : 'The beginning of our story'}
              <small>Use the arrows to turn a page</small>
            </span>
            <button
              type="button"
              className="story-button"
              aria-label="Next page"
              disabled={currentPageIndex >= filteredPages.length - 1}
              onClick={() => turnPage(currentPageIndex + 1)}
            >
              <ArrowRight size={16} />
            </button>
          </div>

          {activeBook === 'song' && (
            <p className="collection-note">
              These are starter songs. Add the melodies that become your memories.
            </p>
          )}
          <p className="shared-notice">
            One shared collection. Anyone with the key can edit every memory.
          </p>
          {statusMsg && (
            <p role="status" className="story-success">
              <Check size={14} /> {statusMsg}
            </p>
          )}
        </main>
      )}

      {editorDraft && (
        <div className="story-modal">
          <section
            role="dialog"
            aria-modal="true"
            aria-label={editorDraft.kind === 'letter' ? 'Letter editor' : 'Song editor'}
            className="story-editor"
          >
            <header>
              <h2>
                {previewMode
                  ? 'A little preview'
                  : editorDraft.kind === 'letter'
                    ? 'Words from the heart'
                    : 'A melody to remember'}
              </h2>
              <button type="button" aria-label="Close editor" onClick={() => setEditorDraft(null)}>
                <X size={20} />
              </button>
            </header>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveDraft('published');
              }}
            >
              {previewMode ? (
                <div className="editor-preview">
                  <h3>{editorDraft.title || 'Your title'}</h3>
                  <FormattedText text={editorDraft.content} />
                </div>
              ) : (
                <>
                  <label>
                    Title
                    <input
                      required
                      maxLength={200}
                      value={editorDraft.title}
                      onChange={(e) => setEditorDraft({ ...editorDraft, title: e.target.value })}
                    />
                  </label>
                  <label>
                    Your name
                    <input
                      required
                      maxLength={100}
                      value={editorDraft.contributor}
                      onChange={(e) =>
                        setEditorDraft({ ...editorDraft, contributor: e.target.value })
                      }
                    />
                  </label>
                  {editorDraft.kind === 'song' && (
                    <>
                      <label>
                        Artist
                        <input
                          required
                          value={editorDraft.artist}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, artist: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Official Spotify or YouTube link
                        <input
                          type="url"
                          required
                          value={editorDraft.listening_url}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, listening_url: e.target.value })
                          }
                        />
                      </label>
                    </>
                  )}
                  <label>
                    {editorDraft.kind === 'letter'
                      ? 'Your letter'
                      : 'The memory behind this song'}
                    <div className="rich-toolbar">
                      <button
                        type="button"
                        aria-label="Bold selected text"
                        onClick={() => wrapSelection('**')}
                      >
                        <Bold size={15} />
                      </button>
                      <button
                        type="button"
                        aria-label="Italic selected text"
                        onClick={() => wrapSelection('*')}
                      >
                        <Italic size={15} />
                      </button>
                      <span>Select text to add emphasis</span>
                    </div>
                    <textarea
                      ref={textareaRef}
                      rows={editorDraft.kind === 'letter' ? 8 : 3}
                      value={editorDraft.content}
                      onChange={(e) =>
                        setEditorDraft({ ...editorDraft, content: e.target.value })
                      }
                    />
                  </label>
                </>
              )}
              {errorMsg && (
                <p role="alert" className="story-error">
                  {errorMsg}
                </p>
              )}
              <footer>
                <button
                  type="button"
                  className="story-button"
                  onClick={() => setPreviewMode((p) => !p)}
                >
                  {previewMode ? 'Back to editing' : 'Preview'}
                </button>
                {editorDraft.kind === 'letter' && (
                  <button
                    type="button"
                    className="story-button"
                    onClick={() => saveDraft('draft')}
                  >
                    Save Shared Draft
                  </button>
                )}
                <button type="submit" className="story-button gold">
                  {editorDraft.kind === 'letter' ? 'Publish' : 'Save Song'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="story-modal">
          <section
            className="story-editor delete-dialog"
            role="alertdialog"
            aria-label="Delete memory"
          >
            <h2>Let this memory go?</h2>
            <p>“{deleteTarget.title}” will be removed for everyone.</p>
            <footer>
              <button
                type="button"
                className="story-button"
                onClick={() => setDeleteTarget(null)}
              >
                Keep it
              </button>
              <button type="button" className="story-button gold" onClick={confirmDelete}>
                Delete memory
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
