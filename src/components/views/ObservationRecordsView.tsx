import React, { useState } from 'react';
import { Download, ArrowRight } from 'lucide-react';
import {
  ExperimentId,
  ExperimentRecord,
  ExperimentSpec,
} from '../../types/lab';
import { exportObservationsToCSV } from '../../utils/storage';

interface ObservationRecordsViewProps {
  experiments: ExperimentSpec[];
  records: Record<ExperimentId, ExperimentRecord>;
  onOpenExperiment: (id: ExperimentId) => void;
}

export const ObservationRecordsView: React.FC<ObservationRecordsViewProps> = ({
  experiments,
  records,
  onOpenExperiment,
}) => {
  const [selectedId, setSelectedId] = useState<ExperimentId>(experiments[0].id);
  const exp = experiments.find((e) => e.id === selectedId) ?? experiments[0];
  const rec = records[exp.id];

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Observation Records Repository
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review recorded experimental datasets across all 10 Makerspace modules and export CSV files
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value as ExperimentId)}
            aria-label="Select experiment observations"
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {experiments.map((e) => (
              <option key={e.id} value={e.id}>
                {e.number}. {e.shortTitle} ({records[e.id].observations.length} trials)
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={rec.observations.length === 0}
            onClick={() =>
              exportObservationsToCSV(exp.title, exp.columns, rec.observations)
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:pointer-events-none rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => onOpenExperiment(exp.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
          >
            Open Module
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">{exp.title}</h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {rec.observations.length} trial{rec.observations.length === 1 ? '' : 's'}
          </span>
        </div>

        {rec.observations.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No readings recorded for this experiment yet. Open the module simulation to capture experimental trials.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3">Trial #</th>
                  <th className="py-2.5 px-3">Source</th>
                  {exp.columns.map((c) => (
                    <th key={c.key} className="py-2.5 px-3 whitespace-nowrap">
                      {c.label} {c.unit ? `(${c.unit})` : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {rec.observations.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-700">#{row.trialNo}</td>
                    <td className="py-2.5 px-3 font-sans text-slate-500">
                      {row.isSample ? 'Sample Demo' : 'Recorded'}
                    </td>
                    {exp.columns.map((c) => {
                      const v = row.data[c.key];
                      return (
                        <td key={c.key} className="py-2.5 px-3 text-slate-900">
                          {typeof v === 'number' && c.precision !== undefined
                            ? v.toFixed(c.precision)
                            : String(v ?? '—')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
