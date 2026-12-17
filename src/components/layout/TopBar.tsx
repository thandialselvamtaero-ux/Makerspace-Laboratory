import React from 'react';
import { Menu } from 'lucide-react';
import { NavSection } from '../../types/lab';

interface TopBarProps {
  activeSection: NavSection;
  onNavigateSection: (section: NavSection) => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onNavigateSection,
  onOpenMobileMenu,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
      {/* Zone 1: Single text element wordmark (+ mobile menu toggle on small viewports) */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection('dashboard')}
          className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
        >
          Makerspace Virtual Lab
        </button>
      </div>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
        {(
          [
            ['dashboard', 'Dashboard'],
            ['history', 'History'],
            ['observations', 'Records'],
            ['resources', 'Resources'],
            ['about', 'About'],
          ] as [NavSection, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigateSection(id)}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 pb-0.5 border-b-2 ${
              activeSection === id
                ? 'text-slate-900 border-teal-600'
                : 'border-transparent'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => onNavigateSection('reports')}
          className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Lab Reports
        </button>
      </div>
    </header>
  );
};
