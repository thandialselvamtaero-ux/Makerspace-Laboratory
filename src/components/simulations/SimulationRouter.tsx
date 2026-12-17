import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  CalculationOutput,
  ExperimentSpec,
  SimParams,
} from '../../types/lab';
import { SimToolsHandling } from './SimToolsHandling';
import { SimAppliances } from './SimAppliances';
import { SimBicycle } from './SimBicycle';
import { SimWeldingSafety } from './SimWeldingSafety';
import { SimGmawPowerSource } from './SimGmawPowerSource';
import { SimJointGroove } from './SimJointGroove';
import { SimMmawWelding } from './SimMmawWelding';
import { SimSolidModelling } from './SimSolidModelling';
import { Sim3DPrinting } from './Sim3DPrinting';
import { SimWoodCnc } from './SimWoodCnc';

interface SimulationRouterProps {
  experiment: ExperimentSpec;
  params: SimParams;
  calc: CalculationOutput;
  onChangeParam: (id: string, value: number | string) => void;
  onResetParams: () => void;
  onRecordReading: () => void;
  observationCount: number;
  justRecorded: boolean;
}

export const SimulationRouter: React.FC<SimulationRouterProps> = ({
  experiment,
  params,
  calc,
  onChangeParam,
  onResetParams,
  onRecordReading,
  observationCount,
  justRecorded,
}) => {
  const renderStage = () => {
    switch (experiment.id) {
      case 'tools-handling':
        return <SimToolsHandling params={params} calc={calc} />;
      case 'home-appliances':
        return <SimAppliances params={params} calc={calc} />;
      case 'bicycle-assembly':
        return <SimBicycle params={params} calc={calc} />;
      case 'welding-safety':
        return <SimWeldingSafety params={params} calc={calc} />;
      case 'gmaw-power-source':
        return <SimGmawPowerSource params={params} calc={calc} />;
      case 'joint-groove-prep':
        return <SimJointGroove params={params} calc={calc} />;
      case 'mmaw-carbon-steel':
        return <SimMmawWelding params={params} calc={calc} />;
      case 'solid-modelling':
        return <SimSolidModelling params={params} calc={calc} />;
      case '3d-printing-fdm':
        return <Sim3DPrinting params={params} calc={calc} />;
      case 'wood-cnc-router':
        return <SimWoodCnc params={params} calc={calc} />;
    }
  };

  const calculatedCols = experiment.columns.filter((c) => c.kind === 'calculated');

  const statusToneStyles = {
    nominal: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    critical: 'bg-rose-50 border-rose-200 text-rose-800',
  }[calc.statusTone];

  const StatusIcon =
    calc.statusTone === 'nominal'
      ? CheckCircle2
      : calc.statusTone === 'warning'
      ? AlertTriangle
      : XCircle;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 ${statusToneStyles}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            {calc.statusLabel}
          </span>
          <p className="text-xs text-slate-600 truncate">{calc.summaryNote}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Controls
          </button>
          <button
            type="button"
            onClick={onRecordReading}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {justRecorded
              ? `Recorded (Trial #${observationCount})`
              : `Record Reading (${observationCount})`}
          </button>
        </div>
      </div>

      {/* Asymmetric Split Workbench: Left/Main Interactive Stage + Right Control Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Interactive Stage (8 cols) */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          {renderStage()}

          {/* Digital Instrument Readout Strip */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Digital Instrument Readouts
              </span>
              <span className="text-[11px] font-mono text-teal-400">
                SI Units · Real-Time Solver
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {calculatedCols.map((col) => {
                const rawVal = calc.values[col.key];
                const formatted =
                  typeof rawVal === 'number' && col.precision !== undefined
                    ? rawVal.toFixed(col.precision)
                    : String(rawVal ?? '—');
                return (
                  <div
                    key={col.key}
                    className="bg-slate-800/70 border border-slate-700/80 rounded-lg px-3 py-2.5"
                  >
                    <div className="text-[11px] text-slate-400 truncate">
                      {col.label}
                    </div>
                    <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
                      <span className="text-lg font-bold text-white">
                        {formatted}
                      </span>
                      {col.unit && (
                        <span className="text-[11px] text-teal-300">
                          {col.unit}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Honest Simulation Scope & Limitation Note */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-800">Model Scope & Limitations: </strong>
              {experiment.simulationLimitation}
            </div>
          </div>
        </div>

        {/* Right Control Panel (4 cols) */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
          <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Experimental Controls
              </h3>
              <p className="text-xs text-slate-500">
                Adjust variables within safe operating ranges
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {experiment.controls.map((ctrl) => {
              const val = params[ctrl.id] ?? ctrl.defaultValue;

              if (ctrl.type === 'select' && ctrl.options) {
                return (
                  <div key={ctrl.id} className="flex flex-col gap-1.5">
                    <label
                      htmlFor={`ctrl-${ctrl.id}`}
                      className="text-xs font-medium text-slate-800 flex items-center justify-between"
                    >
                      <span>{ctrl.label}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {ctrl.symbol}
                      </span>
                    </label>
                    <select
                      id={`ctrl-${ctrl.id}`}
                      value={String(val)}
                      onChange={(e) => onChangeParam(ctrl.id, e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      {ctrl.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500">{ctrl.description}</p>
                  </div>
                );
              }

              const numVal = Number(val);
              const min = ctrl.min ?? 0;
              const max = ctrl.max ?? 100;
              const step = ctrl.step ?? 1;

              return (
                <div key={ctrl.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`ctrl-${ctrl.id}`}
                      className="text-xs font-medium text-slate-800 truncate"
                    >
                      {ctrl.label}{' '}
                      <span className="font-mono text-[11px] text-slate-400">
                        ({ctrl.symbol})
                      </span>
                    </label>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        value={numVal}
                        min={min}
                        max={max}
                        step={step}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          if (!Number.isNaN(parsed)) {
                            const clamped = Math.min(max, Math.max(min, parsed));
                            onChangeParam(ctrl.id, clamped);
                          }
                        }}
                        aria-label={`${ctrl.label} numeric input`}
                        className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      {ctrl.unit && (
                        <span className="text-[11px] font-mono text-slate-500 w-11 truncate">
                          {ctrl.unit}
                        </span>
                      )}
                    </div>
                  </div>
                  <input
                    id={`ctrl-${ctrl.id}`}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={numVal}
                    onChange={(e) => onChangeParam(ctrl.id, parseFloat(e.target.value))}
                    className="lab-slider w-full"
                  />
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums">
                    <span>
                      {min} {ctrl.unit}
                    </span>
                    <span>
                      {max} {ctrl.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
