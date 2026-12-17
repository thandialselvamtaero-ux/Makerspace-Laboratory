import React, { useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExperimentSpec,
  ObservationRow,
  SimParams,
} from '../../types/lab';
import { calculateExperiment } from '../../utils/calculations';
import { exportObservationsToCSV } from '../../utils/storage';

interface ObservationTableProps {
  experiment: ExperimentSpec;
  rows: ObservationRow[];
  currentParams: SimParams;
  onAddCurrentReading: () => void;
  onUpdateRow: (rowId: string, updatedData: Record<string, number | string>) => void;
  onDeleteRow: (rowId: string) => void;
  onResetTable: () => void;
  onLoadSampleData: () => void;
}

export const ObservationTable: React.FC<ObservationTableProps> = ({
  experiment,
  rows,
  currentParams,
  onAddCurrentReading,
  onUpdateRow,
  onDeleteRow,
  onResetTable,
  onLoadSampleData,
}) => {
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  const startEdit = (row: ObservationRow) => {
    setEditingRowId(row.id);
    setValidationError(null);
    const initial: Record<string, string> = {};
    for (const col of experiment.columns) {
      if (col.kind === 'measured') {
        initial[col.key] = String(row.data[col.key] ?? '');
      }
    }
    setDraftValues(initial);
  };

  const saveEdit = (row: ObservationRow) => {
    const mergedParams: SimParams = { ...currentParams, ...row.data };
    for (const col of experiment.columns) {
      if (col.kind === 'measured') {
        const raw = draftValues[col.key];
        const parsed = parseFloat(raw);
        if (Number.isNaN(parsed)) {
          setValidationError(`Invalid numeric entry for "${col.label}".`);
          return;
        }
        // Validate against matching control bounds if present
        const ctrl = experiment.controls.find((c) => c.id === col.key);
        if (ctrl && ctrl.min !== undefined && ctrl.max !== undefined) {
          if (parsed < ctrl.min || parsed > ctrl.max) {
            setValidationError(
              `${col.label} must be within ${ctrl.min} to ${ctrl.max} ${col.unit}.`
            );
            return;
          }
        }
        mergedParams[col.key] = parsed;
      }
    }

    const recalc = calculateExperiment(experiment.id, mergedParams);
    onUpdateRow(row.id, recalc.values);
    setEditingRowId(null);
    setValidationError(null);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Laboratory Observation & Calculation Record
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {rows.length} recorded trial{rows.length === 1 ? '' : 's'} · Directly measured variables and auto-computed derived quantities
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAddCurrentReading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Current Reading
          </button>

          {rows.length === 0 && (
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample Trials
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              exportObservationsToCSV(experiment.title, experiment.columns, rows)
            }
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onResetTable}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:pointer-events-none rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {validationError && (
        <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-xs text-rose-700 font-medium">
          {validationError}
        </div>
      )}

      {/* Table Body */}
      {rows.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No experimental readings recorded yet
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Adjust parameters in the Interactive Simulation (Step 6) and click &ldquo;Record Reading&rdquo;, or click &ldquo;Add Current Reading&rdquo; above to capture the active state.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-2.5 px-3 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                  Trial #
                </th>
                {experiment.columns.map((col) => (
                  <th
                    key={col.key}
                    className="py-2.5 px-3 text-[11px] font-semibold text-slate-700 whitespace-nowrap"
                  >
                    <div className="flex flex-col">
                      <span>{col.label}</span>
                      <span className="text-[10px] font-normal text-slate-500 font-mono">
                        {col.unit ? `${col.unit} · ` : ''}
                        <span
                          className={
                            col.kind === 'measured'
                              ? 'text-slate-600'
                              : 'text-teal-700 font-medium'
                          }
                        >
                          {col.kind === 'measured' ? 'Measured' : 'Calculated'}
                        </span>
                      </span>
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-[11px] font-semibold text-slate-600 text-right whitespace-nowrap no-print">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((row) => {
                const isEditing = editingRowId === row.id;
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      <span>#{row.trialNo}</span>
                      {row.isSample && (
                        <span className="ml-1.5 text-[10px] text-amber-700 font-sans">
                          (Sample)
                        </span>
                      )}
                    </td>

                    {experiment.columns.map((col) => {
                      const val = row.data[col.key];
                      if (isEditing && col.kind === 'measured') {
                        return (
                          <td key={col.key} className="py-1.5 px-2">
                            <input
                              type="number"
                              step="any"
                              value={draftValues[col.key] ?? ''}
                              onChange={(e) =>
                                setDraftValues((prev) => ({
                                  ...prev,
                                  [col.key]: e.target.value,
                                }))
                              }
                              className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-teal-500 rounded focus:outline-none"
                            />
                          </td>
                        );
                      }

                      const display =
                        typeof val === 'number' && col.precision !== undefined
                          ? val.toFixed(col.precision)
                          : String(val ?? '—');

                      return (
                        <td
                          key={col.key}
                          className={`py-2.5 px-3 font-mono tabular-nums whitespace-nowrap ${
                            col.kind === 'calculated'
                              ? 'text-slate-900 font-semibold'
                              : 'text-slate-700'
                          }`}
                        >
                          {display}
                        </td>
                      );
                    })}

                    <td className="py-2.5 px-3 text-right whitespace-nowrap no-print">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveEdit(row)}
                            title="Save & Recalculate"
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRowId(null);
                              setValidationError(null);
                            }}
                            title="Cancel Edit"
                            className="p-1 text-slate-500 hover:bg-slate-100 rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            title="Edit Measured Values"
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRow(row.id)}
                            title="Delete Row"
                            className="p-1 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
