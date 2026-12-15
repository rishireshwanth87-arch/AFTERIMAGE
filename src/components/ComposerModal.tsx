import React, { useState } from 'react';
import {
  MEMORY_CATEGORIES,
  type MemoryCategory,
  type MemoryEntry
} from '../types/memory';
import { compressImageFile } from '../utils/imageTools';

interface ComposerModalProps {
  initial?: MemoryEntry | null;
  onClose: () => void;
  onSave: (entry: MemoryEntry) => Promise<void>;
}

export const ComposerModal: React.FC<ComposerModalProps> = ({
  initial,
  onClose,
  onSave
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [date, setDate] = useState(initial?.date ?? today);
  const [location, setLocation] = useState(initial?.location ?? '');
  const [category, setCategory] = useState<MemoryCategory>(initial?.category ?? 'Milestone');
  const [reflection, setReflection] = useState(initial?.reflection ?? '');
  const [tagsRaw, setTagsRaw] = useState(initial?.tags.join(', ') ?? '');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(initial?.imageDataUrl ?? null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, WebP, GIF).');
      return;
    }
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please give this memory a title.');
      return;
    }
    setBusy(true);
    setError(null);
    const now = Date.now();
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const entry: MemoryEntry = {
      id: initial?.id ?? `mem-${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      date: date || today,
      location: location.trim() || 'Personal Archive',
      category,
      reflection: reflection.trim(),
      tags,
      imageDataUrl,
      favorite: initial?.favorite ?? false,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now
    };

    try {
      await onSave(entry);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save memory');
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Memory Composer">
      <div className="modal-sheet">
        <div className="modal-head">
          <span className="mono-label">{initial ? 'EDIT MEMORY' : 'CAPTURE NEW MEMORY'}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form className="composer-form" onSubmit={handleSubmit}>
          {error && <div className="error-banner">{error}</div>}

          <label className="field">
            <span>Title</span>
            <input
              type="text"
              placeholder="e.g., Sunset over Hussain Sagar"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Date</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>

            <label className="field">
              <span>Location</span>
              <input
                type="text"
                placeholder="Hyderabad, IN"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              >
                {MEMORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Reflection / Note</span>
            <textarea
              rows={4}
              placeholder="Write the story, context, or feeling behind this moment..."
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Tags (comma-separated)</span>
            <input
              type="text"
              placeholder="travel, design, evening"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
          </label>

          <div className="field">
            <span>Photo (Drag &amp; drop or browse · Stored locally in IndexedDB)</span>
            <div
              className={`dropzone ${dragOver ? 'is-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void handleFile(e.dataTransfer.files?.[0]);
              }}
            >
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              {imageDataUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setImageDataUrl(null)}
                >
                  Remove Photo
                </button>
              )}
            </div>
            {imageDataUrl && (
              <img src={imageDataUrl} alt="Memory preview" className="composer-preview-img" />
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving...' : initial ? 'Save Changes' : 'Store in Local Archive'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
