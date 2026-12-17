import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Wrench,
  Flame,
  Box,
  Cpu,
  Cog,
} from 'lucide-react';
import {
  ExperimentId,
  ExperimentRecord,
  ExperimentSpec,
} from '../../types/lab';

interface DashboardProps {
  experiments: ExperimentSpec[];
  records: Record<ExperimentId, ExperimentRecord>;
  onOpenExperiment: (id: ExperimentId) => void;
}

const FILTER_GROUPS = [
  { id: 'all', label: 'All Experiments (10)' },
  { id: 'workshop', label: 'Workshop & Mechanics' },
  { id: 'welding', label: 'Welding Technology' },
  { id: 'digital', label: 'CAD, 3D Print & CNC' },
] as const;

function getGroup(id: ExperimentId): 'workshop' | 'welding' | 'digital' {
  if (id === 'tools-handling' || id === 'home-appliances' || id === 'bicycle-assembly') {
    return 'workshop';
  }
  if (
    id === 'welding-safety' ||
    id === 'gmaw-power-source' ||
    id === 'joint-groove-prep' ||
    id === 'mmaw-carbon-steel'
  ) {
    return 'welding';
  }
  return 'digital';
}

function getCardIcon(id: ExperimentId) {
  switch (id) {
    case 'tools-handling':
      return Wrench;
    case 'home-appliances':
    case 'bicycle-assembly':
      return Cog;
    case 'welding-safety':
    case 'gmaw-power-source':
    case 'joint-groove-prep':
    case 'mmaw-carbon-steel':
      return Flame;
    case 'solid-modelling':
    case '3d-printing-fdm':
      return Box;
    case 'wood-cnc-router':
      return Cpu;
  }
}

export const Dashboard: React.FC<DashboardProps> = ({
  experiments,
  records,
  onOpenExperiment,
}) => {
  const [filter, setFilter] = useState<'all' | 'workshop' | 'welding' | 'digital'>('all');

  const completedCount = experiments.filter((e) => records[e.id]?.completed).length;
  const totalTrials = experiments.reduce(
    (sum, e) => sum + (records[e.id]?.observations.length ?? 0),
    0
  );
  const progressPct = Math.round((completedCount / experiments.length) * 100);

  const recentActivity = experiments
    .filter((e) => records[e.id]?.lastUpdatedAt || records[e.id]?.openedAt)
    .sort((a, b) => {
      const ta = records[a.id].lastUpdatedAt || records[a.id].openedAt || '';
      const tb = records[b.id].lastUpdatedAt || records[b.id].openedAt || '';
      return tb.localeCompare(ta);
    })
    .slice(0, 4);

  const visibleExperiments =
    filter === 'all'
      ? experiments
      : experiments.filter((e) => getGroup(e.id) === filter);

  return (
    <div className="flex flex-col gap-6">
      {/* Institutional Hero Split */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs font-medium text-teal-700 mb-2">
              Department of Mechanical & Manufacturing Engineering · Institutional Digital Lab
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              Makerspace Virtual Laboratory
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-2xl">
              An interactive undergraduate engineering environment integrating precision hand tools, electromechanical appliance servicing, bicycle kinematics, arc welding processes, parametric 3D CAD solid modelling, FDM additive manufacturing, and 3-axis wood CNC routing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenExperiment(experiments[0].id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              Start First Experiment
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenExperiment('solid-modelling')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Explore 3D CAD Studio
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] bg-slate-900">
          <img
            src="/src/assets/images/makerspace_hero_lab_1797501625085.jpg"
            alt="Engineering Makerspace Laboratory interior with hand tools, 3D printers, CNC router, and welding booth"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="text-xs font-medium text-teal-300">
              10 Complete Interactive Modules
            </div>
            <div className="text-xs text-slate-200 mt-0.5">
              2D/3D Simulations · Observation Tables · Recharts Graphs · Printable Reports
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column KPI Progress Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Lab Modules</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {experiments.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">All syllabus experiments</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Completion Progress</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-teal-700">
            {completedCount}/{experiments.length}{' '}
            <span className="text-sm font-medium text-slate-500">({progressPct}%)</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-600 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Recorded Trials</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalTrials}
          </div>
          <div className="text-xs text-slate-500 mt-1">Stored locally in session</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Academic Workflow</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            12 Steps
          </div>
          <div className="text-xs text-slate-500 mt-1">Theory to Viva Voce</div>
        </div>
      </div>

      {/* Filter Bar + Experiment Cards */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Laboratory Experiments
            </h2>
            <p className="text-xs text-slate-500">
              Select any module to launch its interactive simulation, observation table, and lab report
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {FILTER_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setFilter(g.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === g.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleExperiments.map((exp) => {
            const rec = records[exp.id];
            const Icon = getCardIcon(exp.id);
            const trialCount = rec?.observations.length ?? 0;

            return (
              <div
                key={exp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500 font-mono flex items-center gap-1.5">
                      <span>Exp {exp.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{exp.visualizationMode} Sim</span>
                      <span aria-hidden="true">·</span>
                      <span>{exp.estimatedMinutes} min</span>
                    </div>
                    {rec?.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Done
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {exp.title}
                    </h3>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {exp.introduction.background}
                  </p>

                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <strong className="text-slate-700">Key Objective: </strong>
                    {exp.objectives[0]}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {trialCount} reading{trialCount === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenExperiment(exp.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Start Experiment
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom 2-Column Guidance: Recent Activity + Student & Lab Safety Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            Recent Experiment Activity
          </h3>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No experiments opened yet. Select any card above to begin recording laboratory observations.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map((exp) => {
                const rec = records[exp.id];
                const ts = rec.lastUpdatedAt || rec.openedAt;
                return (
                  <div
                    key={exp.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {exp.number}. {exp.shortTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {rec.observations.length} trials ·{' '}
                        {ts ? new Date(ts).toLocaleDateString() : 'Active'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenExperiment(exp.id)}
                      className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
                    >
                      Resume
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Makerspace Safety & Student Instructions
          </h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <li>
              1. Review Steps 1–5 (Introduction, Objectives, Theory, Apparatus, Procedure) before manipulating simulation controls.
            </li>
            <li>
              2. Vary independent parameters systematically in Step 6 and click <strong>Record Reading</strong> to populate the Observation Table.
            </li>
            <li>
              3. Verify derived SI quantities in Step 8, inspect Recharts plots in Step 9, and write your conclusion in Step 11.
            </li>
            <li>
              4. In physical workshop sessions, always wear ANSI Z87.1 eye protection, secure loose clothing, and adhere to machine-specific PPE rules.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
