import React, { useState } from 'react';
import {
  CalculationOutput,
  ExperimentSpec,
  ObservationRow,
  SimParams,
} from '../../types/lab';
import { calculateExperiment } from '../../utils/calculations';

interface CalculationPanelProps {
  experiment: ExperimentSpec;
  currentParams: SimParams;
  liveCalc: CalculationOutput;
  observations: ObservationRow[];
}

export const CalculationPanel: React.FC<CalculationPanelProps> = ({
  experiment,
  currentParams,
  liveCalc,
  observations,
}) => {
  const [selectedSource, setSelectedSource] = useState<string>('live');

  const activeCalc: CalculationOutput = React.useMemo(() => {
    if (selectedSource === 'live') return liveCalc;
    const found = observations.find((r) => r.id === selectedSource);
    if (!found) return liveCalc;
    return calculateExperiment(experiment.id, {
      ...currentParams,
      ...found.data,
    });
  }, [selectedSource, liveCalc, observations, experiment.id, currentParams]);

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Analytical Calculations & Equation Substitutions
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify step-by-step SI derivations using either live simulation inputs or any recorded observation trial
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="calc-source-select"
            className="text-xs font-medium text-slate-600"
          >
            Input Source:
          </label>
          <select
            id="calc-source-select"
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="live">Live Simulation State</option>
            {observations.map((row) => (
              <option key={row.id} value={row.id}>
                Trial #{row.trialNo} {row.isSample ? '(Sample)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Step-by-step substitutions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {activeCalc.steps.map((step, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">
                0{idx + 1}. {step.label}
              </div>
              <div className="mt-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-900">
                {step.equation}
              </div>
              <div className="mt-2 text-xs text-slate-600 font-mono">
                Substitution: {step.substitution}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Computed Result</span>
              <span className="font-mono tabular-nums text-lg font-bold text-teal-700">
                {step.result}{' '}
                <span className="text-xs font-medium text-slate-500">
                  {step.unit}
                </span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Governing Assumptions */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <h4 className="text-xs font-semibold text-slate-900 mb-2">
          Underlying Scientific Assumptions
        </h4>
        <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
          {experiment.theory.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
