import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  ExperimentRecord,
  ExperimentSpec,
  ObservationRow,
  SimParams,
} from '../../types/lab';
import { getDefaultParams } from '../../data/experiments';
import { calculateExperiment } from '../../utils/calculations';
import { SimulationRouter } from '../simulations/SimulationRouter';
import { ObservationTable } from './ObservationTable';
import { CalculationPanel } from './CalculationPanel';
import { GraphPanel } from './GraphPanel';
import { VivaSection } from './VivaSection';

const WORKFLOW_STEPS = [
  { id: 1, short: '1. Intro', title: 'Introduction & Significance' },
  { id: 2, short: '2. Objectives', title: 'Learning Objectives' },
  { id: 3, short: '3. Theory', title: 'Scientific Principles & Equations' },
  { id: 4, short: '4. Apparatus', title: 'Apparatus & Instrumentation' },
  { id: 5, short: '5. Procedure', title: 'Experimental Procedure' },
  { id: 6, short: '6. Simulation', title: 'Interactive Simulation' },
  { id: 7, short: '7. Observation', title: 'Observation Table' },
  { id: 8, short: '8. Calculations', title: 'Analytical Calculations' },
  { id: 9, short: '9. Graphs', title: 'Scientific Graphs' },
  { id: 10, short: '10. Results', title: 'Results Summary' },
  { id: 11, short: '11. Conclusion', title: 'Student Conclusion' },
  { id: 12, short: '12. Viva Voce', title: 'Viva Voce Examination' },
] as const;

interface ExperimentWorkspaceProps {
  experiment: ExperimentSpec;
  record: ExperimentRecord;
  onUpdateRecord: (updater: (prev: ExperimentRecord) => ExperimentRecord) => void;
  onOpenReport: () => void;
  onBackToDashboard: () => void;
}

export const ExperimentWorkspace: React.FC<ExperimentWorkspaceProps> = ({
  experiment,
  record,
  onUpdateRecord,
  onOpenReport,
  onBackToDashboard,
}) => {
  const [activeStep, setActiveStep] = useState<number>(6);
  const [params, setParams] = useState<SimParams>(() => getDefaultParams(experiment));
  const [selectedApparatusId, setSelectedApparatusId] = useState<string>(
    experiment.apparatus[0]?.id ?? ''
  );
  const [justRecorded, setJustRecorded] = useState(false);

  // Reset local simulation params and default step when switching experiments
  useEffect(() => {
    setParams(getDefaultParams(experiment));
    setSelectedApparatusId(experiment.apparatus[0]?.id ?? '');
    setActiveStep(6);
    setJustRecorded(false);
  }, [experiment]);

  const calc = React.useMemo(
    () => calculateExperiment(experiment.id, params),
    [experiment.id, params]
  );

  const handleChangeParam = (id: string, value: number | string) => {
    setParams((prev) => ({ ...prev, [id]: value }));
  };

  const handleResetParams = () => {
    setParams(getDefaultParams(experiment));
  };

  const handleRecordReading = () => {
    const now = new Date().toISOString();
    const newRow: ObservationRow = {
      id: `trial-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      trialNo: record.observations.length + 1,
      timestamp: now,
      isSample: false,
      data: { ...calc.values },
    };
    onUpdateRecord((prev) => ({
      ...prev,
      lastUpdatedAt: now,
      observations: [...prev.observations, newRow],
    }));
    setJustRecorded(true);
    window.setTimeout(() => setJustRecorded(false), 1800);
  };

  const handleUpdateRow = (
    rowId: string,
    updatedData: Record<string, number | string>
  ) => {
    const now = new Date().toISOString();
    onUpdateRecord((prev) => ({
      ...prev,
      lastUpdatedAt: now,
      observations: prev.observations.map((r) =>
        r.id === rowId ? { ...r, isSample: false, data: updatedData } : r
      ),
    }));
  };

  const handleDeleteRow = (rowId: string) => {
    const now = new Date().toISOString();
    onUpdateRecord((prev) => {
      const remaining = prev.observations
        .filter((r) => r.id !== rowId)
        .map((r, idx) => ({ ...r, trialNo: idx + 1 }));
      return {
        ...prev,
        lastUpdatedAt: now,
        observations: remaining,
      };
    });
  };

  const handleResetTable = () => {
    const now = new Date().toISOString();
    onUpdateRecord((prev) => ({
      ...prev,
      lastUpdatedAt: now,
      observations: [],
    }));
  };

  const handleLoadSampleData = () => {
    const now = new Date().toISOString();
    const sampleRows: ObservationRow[] = experiment.sampleTrials.map((d, idx) => ({
      id: `sample-${experiment.id}-${idx + 1}`,
      trialNo: idx + 1,
      timestamp: now,
      isSample: true,
      data: { ...d },
    }));
    onUpdateRecord((prev) => ({
      ...prev,
      lastUpdatedAt: now,
      observations: sampleRows,
    }));
  };

  const handleToggleCompleted = () => {
    const now = new Date().toISOString();
    onUpdateRecord((prev) => ({
      ...prev,
      lastUpdatedAt: now,
      completed: !prev.completed,
    }));
  };

  const handleToggleViva = (qId: string) => {
    onUpdateRecord((prev) => {
      const exists = prev.revealedVivaIds.includes(qId);
      return {
        ...prev,
        revealedVivaIds: exists
          ? prev.revealedVivaIds.filter((id) => id !== qId)
          : [...prev.revealedVivaIds, qId],
      };
    });
  };

  const selectedApparatus =
    experiment.apparatus.find((a) => a.id === selectedApparatusId) ??
    experiment.apparatus[0];

  // Computed summary stats for Step 10 Results
  const calcStats = React.useMemo(() => {
    const calcCols = experiment.columns.filter((c) => c.kind === 'calculated');
    return calcCols.map((col) => {
      const nums = record.observations
        .map((r) => Number(r.data[col.key]))
        .filter((n) => !Number.isNaN(n));
      if (nums.length === 0) {
        return { col, count: 0, min: null, max: null, avg: null };
      }
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
      return { col, count: nums.length, min, max, avg };
    });
  }, [experiment.columns, record.observations]);

  const currentStepInfo = WORKFLOW_STEPS.find((s) => s.id === activeStep)!;

  return (
    <div className="flex flex-col gap-5">
      {/* Experiment Header Context Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-mono">Experiment {experiment.number}</span>
            <span aria-hidden="true">·</span>
            <span>{experiment.category}</span>
            <span aria-hidden="true">·</span>
            <span>{experiment.visualizationMode} Lab</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1.5 text-balance">
            {experiment.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleCompleted}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              record.completed
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {record.completed ? 'Completed' : 'Mark Complete'}
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Lab Report
          </button>
        </div>
      </div>

      {/* 12-Step Academic Workflow Navigation Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {WORKFLOW_STEPS.map((step) => {
            const isActive = activeStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {step.short}
                {step.id === 7 && record.observations.length > 0 && (
                  <span className={`ml-1 font-mono ${isActive ? 'text-teal-300' : 'text-teal-700'}`}>
                    ({record.observations.length})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Header */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-base font-bold text-slate-900">
          Step {activeStep}: {currentStepInfo.title}
        </h2>
        <span className="text-xs font-mono text-slate-500">
          {activeStep} / 12
        </span>
      </div>

      {/* Step Content Area */}
      {activeStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Background
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {experiment.introduction.background}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Practical Engineering Relevance
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {experiment.introduction.practicalRelevance}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Academic Significance
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {experiment.introduction.significance}
            </p>
          </div>
        </div>
      )}

      {activeStep === 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">
            Measurable Learning Objectives
          </h3>
          <ol className="space-y-3">
            {experiment.objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700 flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-sm text-slate-700 leading-relaxed pt-0.5">
                  {obj}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {activeStep === 3 && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Scientific & Engineering Principles
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {experiment.theory.overview}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Physical Interpretation
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {experiment.theory.physicalInterpretation}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Governing Equations & SI Units
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {experiment.theory.equations.map((eq) => (
                <div
                  key={eq.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                >
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    {eq.title}
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 font-mono text-sm font-semibold text-slate-900 mb-3">
                    {eq.formula}
                  </div>
                  <div className="space-y-1">
                    {eq.variables.map((v) => (
                      <div
                        key={v.symbol}
                        className="flex items-center justify-between text-xs text-slate-600"
                      >
                        <span>
                          <strong className="font-mono text-slate-900">
                            {v.symbol}
                          </strong>{' '}
                          — {v.meaning}
                        </span>
                        <span className="font-mono text-teal-700">{v.unit}</span>
                      </div>
                    ))}
                  </div>
                  {eq.assumption && (
                    <p className="mt-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                      Assumption: {eq.assumption}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeStep === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {experiment.apparatus.map((item) => {
              const active = item.id === selectedApparatus?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedApparatusId(item.id)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Wrench className={`w-4 h-4 shrink-0 ${active ? 'text-teal-400' : 'text-slate-500'}`} />
                    <span className="text-sm font-semibold">{item.name}</span>
                  </div>
                  <div className={`text-xs mt-1 font-mono ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {item.specification}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            {experiment.coverImage && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <img
                  src={experiment.coverImage}
                  alt={`Apparatus schematic for ${experiment.title}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-64 object-cover"
                />
              </div>
            )}

            {selectedApparatus && (
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="text-base font-bold text-slate-900">
                  {selectedApparatus.name}
                </h3>
                <p className="text-xs font-mono text-teal-700 mt-1">
                  Specification: {selectedApparatus.specification}
                </p>
                <p className="text-sm text-slate-700 mt-3 leading-relaxed">
                  <strong>Functional Role: </strong>
                  {selectedApparatus.functionRole}
                </p>
                {selectedApparatus.safetyNote && (
                  <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 text-xs text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Handling & Safety Note: </strong>
                      {selectedApparatus.safetyNote}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeStep === 5 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Step-by-Step Virtual Experiment Protocol
            </h3>
            <ol className="space-y-3.5">
              {experiment.procedure.map((stepText, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-slate-700 leading-relaxed pt-0.5">
                    {stepText}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-4 bg-slate-900 text-slate-100 rounded-xl p-5 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Laboratory Safety Rules
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              {experiment.safetyRules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-teal-400 font-mono font-bold">
                    0{idx + 1}.
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeStep === 6 && (
        <SimulationRouter
          experiment={experiment}
          params={params}
          calc={calc}
          onChangeParam={handleChangeParam}
          onResetParams={handleResetParams}
          onRecordReading={handleRecordReading}
          observationCount={record.observations.length}
          justRecorded={justRecorded}
        />
      )}

      {activeStep === 7 && (
        <ObservationTable
          experiment={experiment}
          rows={record.observations}
          currentParams={params}
          onAddCurrentReading={handleRecordReading}
          onUpdateRow={handleUpdateRow}
          onDeleteRow={handleDeleteRow}
          onResetTable={handleResetTable}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeStep === 8 && (
        <CalculationPanel
          experiment={experiment}
          currentParams={params}
          liveCalc={calc}
          observations={record.observations}
        />
      )}

      {activeStep === 9 && (
        <GraphPanel
          experiment={experiment}
          observations={record.observations}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeStep === 10 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Experimental Results & Performance Summary
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated across {record.observations.length} recorded observation trial{record.observations.length === 1 ? '' : 's'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              Open Full Academic Report
            </button>
          </div>

          {record.observations.length === 0 ? (
            <p className="text-sm text-slate-600 py-6 text-center bg-slate-50 rounded-lg border border-slate-200">
              No readings recorded yet. Run trials in Step 6 (Simulation) to generate statistical results.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {calcStats.map(({ col, min, max, avg }) => (
                <div
                  key={col.key}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4"
                >
                  <div className="text-xs font-semibold text-slate-800">
                    {col.label}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {col.unit || 'Dimensionless'}
                  </div>
                  {avg !== null && min !== null && max !== null ? (
                    <div className="mt-3 space-y-1 text-xs font-mono tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Mean:</span>
                        <strong className="text-teal-700">
                          {avg.toFixed(col.precision ?? 2)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Min:</span>
                        <span className="text-slate-800">
                          {min.toFixed(col.precision ?? 2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Max:</span>
                        <span className="text-slate-800">
                          {max.toFixed(col.precision ?? 2)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 text-xs font-mono text-slate-700">
                      Latest: {String(record.observations[record.observations.length - 1]?.data[col.key] ?? '—')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeStep === 11 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Editable Student Conclusion
              </h3>
              <p className="text-xs text-slate-500">
                Automatically saved to browser storage and embedded into your printable Lab Report
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const template = `The experiment "${experiment.title}" was performed using the virtual Makerspace simulation workbench across ${record.observations.length} recorded trials. Experimental trends agreed closely with the governing analytical models, confirming safe operating boundaries and key engineering trade-offs.`;
                onUpdateRecord((prev) => ({
                  ...prev,
                  lastUpdatedAt: new Date().toISOString(),
                  conclusion: template,
                }));
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Insert Draft Template
            </button>
          </div>

          <textarea
            rows={6}
            value={record.conclusion}
            onChange={(e) => {
              const val = e.target.value;
              onUpdateRecord((prev) => ({
                ...prev,
                lastUpdatedAt: new Date().toISOString(),
                conclusion: val,
              }));
            }}
            placeholder="Summarize your experimental observations, engineering insights, sources of potential error, and practical conclusions..."
            className="w-full p-4 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              {record.conclusion.trim().length} characters saved locally
            </span>
            <button
              type="button"
              onClick={handleToggleCompleted}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                record.completed
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {record.completed ? 'Marked as Completed' : 'Save & Mark Experiment Complete'}
            </button>
          </div>
        </div>
      )}

      {activeStep === 12 && (
        <VivaSection
          questions={experiment.vivaQuestions}
          revealedIds={record.revealedVivaIds}
          onToggleReveal={handleToggleViva}
          onRevealAll={() =>
            onUpdateRecord((prev) => ({
              ...prev,
              revealedVivaIds: experiment.vivaQuestions.map((q) => q.id),
            }))
          }
          onHideAll={() =>
            onUpdateRecord((prev) => ({
              ...prev,
              revealedVivaIds: [],
            }))
          }
        />
      )}

      {/* Step Footer Pager */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
          disabled={activeStep === 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Previous Step
        </button>

        <button
          type="button"
          onClick={() => setActiveStep((s) => Math.min(12, s + 1))}
          disabled={activeStep === 12}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none rounded-lg transition-colors"
        >
          Next Step
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
