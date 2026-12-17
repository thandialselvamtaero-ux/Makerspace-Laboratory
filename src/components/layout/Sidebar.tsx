import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  Info,
  LayoutDashboard,
  X,
} from 'lucide-react';
import {
  ExperimentId,
  ExperimentRecord,
  ExperimentSpec,
  NavSection,
} from '../../types/lab';

interface SidebarProps {
  experiments: ExperimentSpec[];
  records: Record<ExperimentId, ExperimentRecord>;
  activeSection: NavSection;
  activeExperimentId: ExperimentId;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigateSection: (section: NavSection) => void;
  onSelectExperiment: (id: ExperimentId) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  experiments,
  records,
  activeSection,
  activeExperimentId,
  mobileOpen,
  onCloseMobile,
  onNavigateSection,
  onSelectExperiment,
}) => {
  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'history', label: 'Experiment History', icon: History },
    { id: 'observations', label: 'Observation Records', icon: ClipboardList },
    { id: 'reports', label: 'Student Lab Reports', icon: FileText },
    { id: 'resources', label: 'Learning Resources', icon: BookOpen },
    { id: 'about', label: 'About Virtual Lab', icon: Info },
  ];

  const completedCount = experiments.filter((e) => records[e.id]?.completed).length;

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-72">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold text-slate-900 font-display">
            Makerspace Lab
          </div>
          <div className="text-[11px] text-slate-500">
            Mechanical & Manufacturing Eng.
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          aria-label="Close navigation drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {/* Primary Lab Navigation */}
        <nav aria-label="Laboratory sections" className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigateSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* All 10 Experiment Modules */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Experiments (10)</span>
            <span className="font-mono tabular-nums text-teal-700">
              {completedCount}/10
            </span>
          </div>

          <div className="space-y-0.5">
            {experiments.map((exp) => {
              const isSelected =
                activeSection === 'experiment' && activeExperimentId === exp.id;
              const rec = records[exp.id];
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    onSelectExperiment(exp.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-teal-50 text-teal-900 font-semibold border border-teal-200'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {exp.number}
                    </span>
                    <span className="truncate">{exp.shortTitle}</span>
                  </span>

                  {rec?.completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : rec?.observations.length > 0 ? (
                    <span className="text-[10px] font-mono text-slate-500 shrink-0 tabular-nums">
                      {rec.observations.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{content}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
