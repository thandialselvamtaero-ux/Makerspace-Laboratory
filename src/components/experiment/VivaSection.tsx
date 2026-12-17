import React, { useState } from 'react';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { VivaQuestion } from '../../types/lab';

interface VivaSectionProps {
  questions: VivaQuestion[];
  revealedIds: string[];
  onToggleReveal: (id: string) => void;
  onRevealAll: () => void;
  onHideAll: () => void;
}

const CATEGORIES = ['All', 'Theory', 'Apparatus', 'Safety', 'Calculations', 'Application'] as const;

export const VivaSection: React.FC<VivaSectionProps> = ({
  questions,
  revealedIds,
  onToggleReveal,
  onRevealAll,
  onHideAll,
}) => {
  const [filter, setFilter] = useState<string>('All');

  const filtered =
    filter === 'All'
      ? questions
      : questions.filter((q) => q.category === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Viva Voce Oral Examination Bank ({questions.length} Questions)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {revealedIds.length} of {questions.length} answers reviewed · Test yourself before revealing solutions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRevealAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Reveal All
          </button>
          <button
            type="button"
            onClick={onHideAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <EyeOff className="w-3.5 h-3.5" />
            Hide All
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === cat
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Question Cards */}
      <div className="flex flex-col gap-3">
        {filtered.map((q, idx) => {
          const isOpen = revealedIds.includes(q.id);
          return (
            <div
              key={q.id}
              className="bg-white border border-slate-200 rounded-xl p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="text-[11px] font-mono text-slate-500 mb-1 flex items-center gap-2">
                    <span>Q{String(idx + 1).padStart(2, '0')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.category}</span>
                    {isOpen && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Reviewed
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {q.question}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleReveal(q.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isOpen
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {isOpen ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide Answer
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Show Answer
                    </>
                  )}
                </button>
              </div>

              {isOpen && (
                <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-700 leading-relaxed bg-slate-50/70 rounded-lg p-3">
                  <strong className="text-slate-900">Model Answer: </strong>
                  {q.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
