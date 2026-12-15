import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ComposerModal } from './components/ComposerModal';
import { ReaderModal } from './components/ReaderModal';
import { TimelineScrubber } from './components/TimelineScrubber';
import {
  MEMORY_CATEGORIES,
  type MemoryCategory,
  type MemoryEntry
} from './types/memory';
import {
  getAllMemories,
  putMemory,
  removeMemory,
  replaceAllMemories
} from './utils/memoryDb';

export const App: React.FC = () => {
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MemoryCategory>('All');
  const [yearFilter, setYearFilter] = useState<string>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [viewMode, setViewMode] = useState<'timeline' | 'contact'>('timeline');
  const [activeId, setActiveId] = useState<string | null>(null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<MemoryEntry | null>(null);
  const [readingMemory, setReadingMemory] = useState<MemoryEntry | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const importRef = useRef<HTMLInputElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    void (async () => {
      try {
        const loaded = await getAllMemories();
        setMemories(loaded);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setComposerOpen(false);
        setEditingMemory(null);
        setReadingMemory(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setStatusNote(msg);
    setTimeout(() => setStatusNote(null), 2600);
  };

  const availableYears = useMemo(() => {
    const years = new Set(memories.map((m) => m.date.slice(0, 4)).filter(Boolean));
    return ['All', ...Array.from(years).sort((a, b) => b.localeCompare(a))];
  }, [memories]);

  const archiveStats = useMemo(() => {
    const photos = memories.filter((m) => Boolean(m.imageDataUrl)).length;
    const favorites = memories.filter((m) => m.favorite).length;
    const approxBytes = new Blob([JSON.stringify(memories)]).size;
    const approxKb = Math.max(1, Math.round(approxBytes / 1024));
    return {
      total: memories.length,
      photos,
      favorites,
      years: Math.max(0, availableYears.length - 1),
      approxKb
    };
  }, [memories, availableYears]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories
      .filter((m) => {
        if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
        if (yearFilter !== 'All' && !m.date.startsWith(yearFilter)) return false;
        if (favoritesOnly && !m.favorite) return false;
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.reflection.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          m.tags.some((t) => t.includes(q))
        );
      })
      .sort((a, b) =>
        sortOrder === 'newest'
          ? b.date.localeCompare(a.date) || b.createdAt - a.createdAt
          : a.date.localeCompare(b.date) || a.createdAt - b.createdAt
      );
  }, [memories, search, categoryFilter, yearFilter, favoritesOnly, sortOrder]);

  const chronologicalForScrubber = useMemo(
    () =>
      [...filtered].sort(
        (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt
      ),
    [filtered]
  );

  const readingIndex = readingMemory
    ? filtered.findIndex((m) => m.id === readingMemory.id)
    : -1;

  const handleSaveMemory = async (entry: MemoryEntry) => {
    await putMemory(entry);
    setMemories((prev) => {
      const exists = prev.some((m) => m.id === entry.id);
      return exists ? prev.map((m) => (m.id === entry.id ? entry : m)) : [entry, ...prev];
    });
    setActiveId(entry.id);
    if (readingMemory?.id === entry.id) setReadingMemory(entry);
    showToast('Saved locally to IndexedDB');
  };

  const handleDeleteMemory = async (id: string) => {
    await removeMemory(id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
    setReadingMemory(null);
    showToast('Memory removed from archive');
  };

  const handleToggleFavorite = async (entry: MemoryEntry) => {
    const updated = { ...entry, favorite: !entry.favorite, updatedAt: Date.now() };
    await handleSaveMemory(updated);
  };

  const handleJumpTo = (id: string) => {
    setActiveId(id);
    const el = cardRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleExportArchive = () => {
    const payload = {
      app: 'AFTERIMAGE',
      exportedAt: new Date().toISOString(),
      count: memories.length,
      memories
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `afterimage-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON archive');
  };

  const handleImportArchive = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { memories?: MemoryEntry[] } | MemoryEntry[];
      const list = Array.isArray(parsed) ? parsed : parsed.memories;
      if (!Array.isArray(list)) throw new Error('Invalid archive format');
      await replaceAllMemories(list);
      setMemories(list);
      showToast(`Imported ${list.length} memories`);
    } catch {
      showToast('Failed to import archive JSON');
    }
  };

  return (
    <div className="archive-shell">
      <header className="archive-header">
        <div className="brand-block">
          <div className="brand-eyebrow">
            <span className="local-dot" aria-hidden="true" />
            <span>LOCAL-FIRST ARCHIVE · INDEXEDDB</span>
          </div>
          <h1>AFTERIMAGE</h1>
          <p>
            A calm chronological timeline for photos, notes, and milestones—stored 100% locally in
            your browser with zero cloud lock-in.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingMemory(null);
              setComposerOpen(true);
            }}
          >
            + Capture Memory
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleExportArchive}>
            Export JSON ↓
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => importRef.current?.click()}
          >
            Import JSON ↑
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => void handleImportArchive(e.target.files?.[0])}
          />
          <a
            href="https://reshdev.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            Portfolio ↗
          </a>
        </div>
      </header>

      <section className="stats-strip" aria-label="Archive Statistics">
        <div className="stat-box">
          <span>MEMORIES</span>
          <strong>{archiveStats.total}</strong>
        </div>
        <div className="stat-box">
          <span>PHOTOS</span>
          <strong>{archiveStats.photos}</strong>
        </div>
        <div className="stat-box">
          <span>FAVORITES</span>
          <strong>{archiveStats.favorites}</strong>
        </div>
        <div className="stat-box">
          <span>LOCAL FOOTPRINT</span>
          <strong>{archiveStats.approxKb} KB</strong>
        </div>
      </section>

      {statusNote && (
        <div className="toast-status" role="status">
          {statusNote}
        </div>
      )}

      <TimelineScrubber
        memories={chronologicalForScrubber}
        activeId={activeId}
        onJumpTo={handleJumpTo}
      />

      <section className="filter-bar" aria-label="Filter and Search Memories">
        <input
          type="search"
          className="search-input"
          placeholder="Search titles, locations, reflections, or #tags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search memories"
        />

        <div className="filter-pills" role="group" aria-label="Category Filter">
          {(['All', ...MEMORY_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${categoryFilter === cat ? 'is-active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="filter-right">
          {availableYears.length > 2 && (
            <select
              className="sort-select"
              value={yearFilter}
              aria-label="Filter by year"
              onChange={(e) => setYearFilter(e.target.value)}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y === 'All' ? 'All Years' : y}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className={`filter-chip ${favoritesOnly ? 'is-active' : ''}`}
            onClick={() => setFavoritesOnly((v) => !v)}
          >
            ★ Favorites
          </button>

          <select
            className="sort-select"
            value={sortOrder}
            aria-label="Sort order"
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Chronological</option>
          </select>

          <div className="view-toggle" role="group" aria-label="View Mode">
            <button
              type="button"
              className={`filter-chip ${viewMode === 'timeline' ? 'is-active' : ''}`}
              onClick={() => setViewMode('timeline')}
            >
              Timeline
            </button>
            <button
              type="button"
              className={`filter-chip ${viewMode === 'contact' ? 'is-active' : ''}`}
              onClick={() => setViewMode('contact')}
            >
              Contact Sheet
            </button>
          </div>
        </div>
      </section>

      <main className={viewMode === 'timeline' ? 'timeline-feed' : 'contact-grid'}>
        {loading ? (
          <div className="empty-state">Loading local archive...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <p>No memories match your current filter.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All');
                setYearFilter('All');
                setFavoritesOnly(false);
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'timeline' ? (
          filtered.map((entry) => (
            <article
              key={entry.id}
              ref={(el) => {
                cardRefs.current[entry.id] = el;
              }}
              className={`memory-card ${activeId === entry.id ? 'is-highlighted' : ''}`}
              onClick={() => {
                setActiveId(entry.id);
                setReadingMemory(entry);
              }}
            >
              <div className="memory-date-col">
                <span className="memory-date">{entry.date}</span>
                <span className="memory-loc">{entry.location}</span>
                <span className="category-badge">{entry.category}</span>
              </div>

              <div className="memory-content-col">
                <div className="memory-title-row">
                  <h2>{entry.title}</h2>
                  {entry.favorite && <span className="fav-star" aria-label="Favorite">★</span>}
                </div>
                <p>{entry.reflection}</p>
                {entry.tags.length > 0 && (
                  <div className="tag-row">
                    {entry.tags.map((tag) => (
                      <span key={tag} className="tag-chip">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {entry.imageDataUrl && (
                <div className="memory-thumb-col">
                  <img src={entry.imageDataUrl} alt={entry.title} loading="lazy" />
                </div>
              )}
            </article>
          ))
        ) : (
          filtered.map((entry, idx) => (
            <article
              key={entry.id}
              ref={(el) => {
                cardRefs.current[entry.id] = el;
              }}
              className={`contact-card ${activeId === entry.id ? 'is-highlighted' : ''}`}
              onClick={() => {
                setActiveId(entry.id);
                setReadingMemory(entry);
              }}
            >
              <div className="contact-frame-bar">
                <span>FRAME {String(idx + 1).padStart(2, '0')}</span>
                <span>{entry.date}</span>
              </div>
              {entry.imageDataUrl && (
                <div className="contact-img-wrap">
                  <img src={entry.imageDataUrl} alt={entry.title} loading="lazy" />
                </div>
              )}
              <div className="contact-meta">
                <h3>{entry.title}</h3>
                <span className="category-badge">{entry.category}</span>
              </div>
            </article>
          ))
        )}
      </main>

      <footer className="archive-footer">
        <span>AFTERIMAGE · {memories.length} memories stored locally in IndexedDB</span>
        <span>Zero tracking · Zero external servers</span>
      </footer>

      {composerOpen && (
        <ComposerModal
          initial={editingMemory}
          onClose={() => {
            setComposerOpen(false);
            setEditingMemory(null);
          }}
          onSave={handleSaveMemory}
        />
      )}

      {readingMemory && (
        <ReaderModal
          memory={readingMemory}
          hasPrev={readingIndex > 0}
          hasNext={readingIndex >= 0 && readingIndex < filtered.length - 1}
          onPrev={() => {
            if (readingIndex > 0) {
              const prevEntry = filtered[readingIndex - 1];
              setActiveId(prevEntry.id);
              setReadingMemory(prevEntry);
            }
          }}
          onNext={() => {
            if (readingIndex >= 0 && readingIndex < filtered.length - 1) {
              const nextEntry = filtered[readingIndex + 1];
              setActiveId(nextEntry.id);
              setReadingMemory(nextEntry);
            }
          }}
          onClose={() => setReadingMemory(null)}
          onEdit={(m) => {
            setReadingMemory(null);
            setEditingMemory(m);
            setComposerOpen(true);
          }}
          onDelete={(id) => void handleDeleteMemory(id)}
          onToggleFavorite={(m) => void handleToggleFavorite(m)}
        />
      )}
    </div>
  );
};

export default App;
