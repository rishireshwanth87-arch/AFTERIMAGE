import React from 'react';
import type { MemoryEntry } from '../types/memory';

interface ReaderModalProps {
  memory: MemoryEntry;
  onClose: () => void;
  onEdit: (memory: MemoryEntry) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (memory: MemoryEntry) => void;
}

export const ReaderModal: React.FC<ReaderModalProps> = ({
  memory,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite
}) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={memory.title}>
      <article className="reader-sheet">
        <div className="modal-head">
          <div className="reader-meta-pills">
            <span className="mono-label">{memory.date}</span>
            <span className="category-badge">{memory.category}</span>
            <span className="mono-muted">{memory.location}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {memory.imageDataUrl && (
          <div className="reader-media">
            <img src={memory.imageDataUrl} alt={memory.title} />
          </div>
        )}

        <div className="reader-body">
          <h2>{memory.title}</h2>
          <p className="reader-text">{memory.reflection || 'No reflection note added yet.'}</p>

          {memory.tags.length > 0 && (
            <div className="tag-row">
              {memory.tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="reader-actions">
            <button
              type="button"
              className={`btn btn-ghost ${memory.favorite ? 'is-fav' : ''}`}
              onClick={() => onToggleFavorite(memory)}
            >
              {memory.favorite ? '★ Favorited' : '☆ Favorite'}
            </button>
            <div className="reader-right-actions">
              <button type="button" className="btn btn-ghost" onClick={() => onEdit(memory)}>
                Edit
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onDelete(memory.id)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
