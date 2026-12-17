import React, { useState } from 'react';
import { BookOpen, Search, ShieldAlert, Wrench } from 'lucide-react';
import { ExperimentId, ExperimentSpec } from '../../types/lab';

interface LearningResourcesViewProps {
  experiments: ExperimentSpec[];
  onOpenExperiment: (id: ExperimentId) => void;
}

export const LearningResourcesView: React.FC<LearningResourcesViewProps> = ({
  experiments,
  onOpenExperiment,
}) => {
  const [query, setQuery] = useState('');
  const [selectedExp, setSelectedExp] = useState<string>('all');

  const q = query.trim().toLowerCase();
  const filtered = experiments.filter((exp) => {
    if (selectedExp !== 'all' && exp.id !== selectedExp) return false;
    if (!q) return true;
    return (
      exp.title.toLowerCase().includes(q) ||
      exp.theory.overview.toLowerCase().includes(q) ||
      exp.apparatus.some((a) => a.name.toLowerCase().includes(q)) ||
      exp.theory.equations.some((eq) => eq.title.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Makerspace Learning Resources & Reference Manual
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Formulas, engineering definitions, apparatus specifications, troubleshooting matrices, and safety guidelines
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search formulas, tools, defects..."
              className="pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg w-60 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={selectedExp}
            onChange={(e) => setSelectedExp(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All 10 Experiments</option>
            {experiments.map((e) => (
              <option key={e.id} value={e.id}>
                {e.number}. {e.shortTitle}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {filtered.map((exp) => (
          <section
            key={exp.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="text-xs font-mono text-teal-700">
                  Module {exp.number} · {exp.category}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  {exp.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenExperiment(exp.id)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Open Simulation
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {/* Key Equations */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                  <BookOpen className="w-3.5 h-3.5 text-teal-700" />
                  Key Formulas & Units
                </h3>
                <div className="space-y-2">
                  {exp.theory.equations.map((eq) => (
                    <div key={eq.id} className="bg-white border border-slate-200 rounded p-2">
                      <div className="font-medium text-slate-700">{eq.title}</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5">
                        {eq.formula}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Troubleshooting & Common Errors */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                  <Wrench className="w-3.5 h-3.5 text-slate-700" />
                  Common Errors & Troubleshooting
                </h3>
                <div className="space-y-2.5">
                  {exp.troubleshootingTips.map((t, idx) => (
                    <div key={idx} className="bg-white border border-slate-200 rounded p-2.5">
                      <div className="font-semibold text-slate-900">{t.issue}</div>
                      <div className="text-slate-500 mt-0.5">Cause: {t.cause}</div>
                      <div className="text-teal-700 mt-0.5">Remedy: {t.remedy}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Safety Guidance */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  Safety & Workshop Practice
                </h3>
                <ul className="space-y-2 text-slate-600 leading-relaxed list-disc list-inside">
                  {exp.safetyRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
