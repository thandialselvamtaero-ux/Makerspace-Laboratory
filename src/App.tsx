import { useEffect, useState } from 'react';
import { EXPERIMENTS, EXPERIMENT_MAP } from './data/experiments';
import {
  ExperimentId,
  ExperimentRecord,
  NavSection,
  StudentProfile,
} from './types/lab';
import {
  createEmptyRecord,
  loadAllRecords,
  loadStudentProfile,
  saveAllRecords,
  saveStudentProfile,
} from './utils/storage';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { Dashboard } from './components/dashboard/Dashboard';
import { ExperimentWorkspace } from './components/experiment/ExperimentWorkspace';
import { HistoryPanel } from './components/views/HistoryPanel';
import { ObservationRecordsView } from './components/views/ObservationRecordsView';
import { ReportGenerator } from './components/views/ReportGenerator';
import { LearningResourcesView } from './components/views/LearningResourcesView';
import { AboutLabView } from './components/views/AboutLabView';

const ALL_IDS = EXPERIMENTS.map((e) => e.id);

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [activeExperimentId, setActiveExperimentId] = useState<ExperimentId>(
    EXPERIMENTS[0].id
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<Record<ExperimentId, ExperimentRecord>>(
    () => loadAllRecords(ALL_IDS)
  );
  const [studentProfile, setStudentProfile] = useState<StudentProfile>(() =>
    loadStudentProfile()
  );

  useEffect(() => {
    saveAllRecords(records);
  }, [records]);

  useEffect(() => {
    saveStudentProfile(studentProfile);
  }, [studentProfile]);

  const handleOpenExperiment = (id: ExperimentId) => {
    const now = new Date().toISOString();
    setRecords((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        openedAt: prev[id].openedAt || now,
        lastUpdatedAt: now,
      },
    }));
    setActiveExperimentId(id);
    setActiveSection('experiment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateRecord = (
    id: ExperimentId,
    updater: (prev: ExperimentRecord) => ExperimentRecord
  ) => {
    setRecords((prev) => ({
      ...prev,
      [id]: updater(prev[id]),
    }));
  };

  const handleResetAllHistory = () => {
    const fresh = {} as Record<ExperimentId, ExperimentRecord>;
    for (const id of ALL_IDS) {
      fresh[id] = createEmptyRecord(id);
    }
    setRecords(fresh);
  };

  const activeExperiment = EXPERIMENT_MAP[activeExperimentId] ?? EXPERIMENTS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        experiments={EXPERIMENTS}
        records={records}
        activeSection={activeSection}
        activeExperimentId={activeExperimentId}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigateSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectExperiment={handleOpenExperiment}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          onNavigateSection={(sec) => {
            setActiveSection(sec);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <Dashboard
              experiments={EXPERIMENTS}
              records={records}
              onOpenExperiment={handleOpenExperiment}
            />
          )}

          {activeSection === 'experiment' && (
            <ExperimentWorkspace
              experiment={activeExperiment}
              record={records[activeExperiment.id]}
              onUpdateRecord={(updater) =>
                handleUpdateRecord(activeExperiment.id, updater)
              }
              onOpenReport={() => {
                setActiveSection('reports');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackToDashboard={() => {
                setActiveSection('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeSection === 'history' && (
            <HistoryPanel
              experiments={EXPERIMENTS}
              records={records}
              onOpenExperiment={handleOpenExperiment}
              onResetAllHistory={handleResetAllHistory}
            />
          )}

          {activeSection === 'observations' && (
            <ObservationRecordsView
              experiments={EXPERIMENTS}
              records={records}
              onOpenExperiment={handleOpenExperiment}
            />
          )}

          {activeSection === 'reports' && (
            <ReportGenerator
              experiments={EXPERIMENTS}
              records={records}
              initialExperimentId={activeExperimentId}
              studentProfile={studentProfile}
              onUpdateProfile={setStudentProfile}
              onUpdateConclusion={(id, conclusion) =>
                handleUpdateRecord(id, (prev) => ({
                  ...prev,
                  lastUpdatedAt: new Date().toISOString(),
                  conclusion,
                }))
              }
            />
          )}

          {activeSection === 'resources' && (
            <LearningResourcesView
              experiments={EXPERIMENTS}
              onOpenExperiment={handleOpenExperiment}
            />
          )}

          {activeSection === 'about' && <AboutLabView />}
        </main>
      </div>
    </div>
  );
}
