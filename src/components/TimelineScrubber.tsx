import React from 'react';
import type { MemoryEntry } from '../types/memory';

interface TimelineScrubberProps {
  memories: MemoryEntry[];
  activeId: string | null;
  onJumpTo: (id: string) => void;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  memories,
  activeId,
  onJumpTo
}) => {
  if (memories.length === 0) return null;

  const activeIdx = Math.max(
    0,
    memories.findIndex((m) => m.id === activeId)
  );

  const active = memories[activeIdx] ?? memories[0];

  return (
    <section className="scrubber-panel" aria-label="Chronological Timeline Scrubber">
      <div className="scrubber-top">
        <span className="mono-label">CHRONOLOGICAL AXIS · {memories.length} ENTRIES</span>
        <span className="mono-label">
          {active.date} — {active.title}
        </span>
      </div>

      <div className="scrubber-rail">
        <div className="scrubber-markers" aria-hidden="true">
          {memories.map((m, idx) => {
            const pct = memories.length === 1 ? 50 : (idx / (memories.length - 1)) * 100;
            return (
              <button
                key={m.id}
                type="button"
                className={`marker-dot ${m.id === active.id ? 'is-active' : ''}`}
                style={{ left: `${pct}%` }}
                title={`${m.date} · ${m.title}`}
                onClick={() => onJumpTo(m.id)}
              />
            );
          })}
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(0, memories.length - 1)}
          step={1}
          value={activeIdx}
          aria-label="Scrub chronological memory timeline"
          onChange={(e) => {
            const target = memories[Number(e.target.value)];
            if (target) onJumpTo(target.id);
          }}
        />
      </div>

      <div className="scrubber-dates">
        <span>{memories[0]?.date}</span>
        <span>{memories[memories.length - 1]?.date}</span>
      </div>
    </section>
  );
};
