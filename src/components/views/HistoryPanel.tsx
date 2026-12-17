import React from 'react';
import { ArrowRight, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import {
  ExperimentId,
  ExperimentRecord,
  ExperimentSpec,
} from '../../types/lab';

interface HistoryPanelProps {
  experiments: ExperimentSpec[];
  records: Record<ExperimentId, ExperimentRecord>;
  onOpenExperiment: (id: ExperimentId) => void;
  onResetAllHistory: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  experiments,
  records,
  onOpenExperiment,
  onResetAllHistory,
}) => {
  const completedCount = experiments.filter((e) => records[e.id]?.completed).length;
  const openedCount = experiments.filter((e) => Boolean(records[e.id]?.openedAt)).length;
  const totalReadings = experiments.reduce(
    (sum, e) => sum + (records[e.id]?.observations.length ?? 0),
    0
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Student Experiment History
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {openedCount} of {experiments.length} modules opened · {completedCount} completed · {totalReadings} total observation readings saved
          </p>
        </div>
        <button
          type="button"
          onClick={onResetAllHistory}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All Lab Records
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Experiment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Recorded Trials</th>
                <th className="py-3 px-4">Viva Reviewed</th>
                <th className="py-3 px-4">Last Activity</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {experiments.map((exp) => {
                const rec = records[exp.id];
                const lastDate = rec.lastUpdatedAt || rec.openedAt;
                return (
                  <tr key={exp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {exp.number}. {exp.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {exp.category}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {rec.completed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                        </span>
                      ) : rec.openedAt ? (
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                          <Clock className="w-3.5 h-3.5" /> In Progress
                        </span>
                      ) : (
                        <span className="text-slate-400">Not Started</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-800">
                      {rec.observations.length}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                      {rec.revealedVivaIds.length} / {exp.vivaQuestions.length}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {lastDate ? new Date(lastDate).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenExperiment(exp.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        {rec.openedAt ? 'Revisit' : 'Start'}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
