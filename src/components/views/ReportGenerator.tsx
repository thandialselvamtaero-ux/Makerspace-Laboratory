import React, { useState } from 'react';
import { Printer } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExperimentId,
  ExperimentRecord,
  ExperimentSpec,
  StudentProfile,
} from '../../types/lab';
import { calculateExperiment } from '../../utils/calculations';
import { getDefaultParams } from '../../data/experiments';

interface ReportGeneratorProps {
  experiments: ExperimentSpec[];
  records: Record<ExperimentId, ExperimentRecord>;
  initialExperimentId: ExperimentId;
  studentProfile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
  onUpdateConclusion: (id: ExperimentId, conclusion: string) => void;
}

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  experiments,
  records,
  initialExperimentId,
  studentProfile,
  onUpdateProfile,
  onUpdateConclusion,
}) => {
  const [selectedId, setSelectedId] = useState<ExperimentId>(initialExperimentId);
  const [reportDate, setReportDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  const exp = experiments.find((e) => e.id === selectedId) ?? experiments[0];
  const rec = records[exp.id];
  const graph = exp.graphs[0];

  const sampleOrRecordedCalc = React.useMemo(() => {
    const latest = rec.observations[rec.observations.length - 1];
    const base = getDefaultParams(exp);
    return calculateExperiment(exp.id, latest ? { ...base, ...latest.data } : base);
  }, [exp, rec.observations]);

  const chartData = React.useMemo(() => {
    if (!graph) return [];
    return [...rec.observations]
      .map((r) => ({ trialNo: r.trialNo, ...r.data }))
      .sort(
        (a, b) =>
          Number((a as Record<string, unknown>)[graph.xKey] ?? 0) -
          Number((b as Record<string, unknown>)[graph.xKey] ?? 0)
      );
  }, [rec.observations, graph]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Report Configuration Toolbar (Hidden in Print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Student Laboratory Report Generator
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize student metadata and conclusion, then use your browser&apos;s Print / Save as PDF dialog for A4 export
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Experiment Module
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value as ExperimentId)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              {experiments.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.number}. {e.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Student Name
            </label>
            <input
              type="text"
              value={studentProfile.name}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, name: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Roll Number / ID
            </label>
            <input
              type="text"
              value={studentProfile.rollNumber}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, rollNumber: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Department
            </label>
            <input
              type="text"
              value={studentProfile.department}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, department: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Institution
            </label>
            <input
              type="text"
              value={studentProfile.institution}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, institution: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Course Code
              </label>
              <input
                type="text"
                value={studentProfile.course}
                onChange={(e) =>
                  onUpdateProfile({ ...studentProfile, course: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Date
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Printable Academic Report Sheet */}
      <article className="print-container bg-white border border-slate-200 rounded-xl p-6 sm:p-10 max-w-5xl mx-auto w-full flex flex-col gap-6">
        {/* Report Title Block */}
        <header className="border-b-2 border-slate-900 pb-4 flex flex-col gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {studentProfile.institution}
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Experiment {exp.number}: {exp.title}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs text-slate-700">
            <div><strong>Student:</strong> {studentProfile.name}</div>
            <div><strong>Roll No:</strong> <span className="font-mono">{studentProfile.rollNumber}</span></div>
            <div><strong>Course:</strong> {studentProfile.course}</div>
            <div><strong>Date:</strong> <span className="font-mono">{reportDate}</span></div>
            <div className="col-span-2"><strong>Department:</strong> {studentProfile.department}</div>
            <div className="col-span-2"><strong>Category:</strong> {exp.category}</div>
          </div>
        </header>

        {/* Aim & Objectives */}
        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            1. Aim & Objectives
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed mb-2">
            {exp.introduction.background}
          </p>
          <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
            {exp.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </section>

        {/* Theory & Equations */}
        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            2. Theory & Governing Equations
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed mb-3">
            {exp.theory.overview}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {exp.theory.equations.map((eq) => (
              <div key={eq.id} className="border border-slate-200 rounded-lg p-3 bg-slate-50">
                <div className="text-xs font-semibold text-slate-800">{eq.title}</div>
                <div className="font-mono text-xs font-bold text-slate-900 mt-1">{eq.formula}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Apparatus & Procedure */}
        <section className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
              3. Apparatus Required
            </h3>
            <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
              {exp.apparatus.map((a) => (
                <li key={a.id}>
                  <strong>{a.name}</strong> ({a.specification})
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
              4. Experimental Procedure
            </h3>
            <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1">
              {exp.procedure.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
          </div>
        </section>

        {/* Observation Table */}
        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            5. Observation Table ({rec.observations.length} Trials)
          </h3>
          {rec.observations.length === 0 ? (
            <p className="text-xs text-slate-500 italic border border-slate-200 rounded-lg p-4">
              No experimental readings recorded for this module yet. Record trials in Step 6 to populate this table.
            </p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="py-2 px-2.5">Trial</th>
                    {exp.columns.map((c) => (
                      <th key={c.key} className="py-2 px-2.5 whitespace-nowrap">
                        {c.label} {c.unit ? `(${c.unit})` : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {rec.observations.map((r) => (
                    <tr key={r.id}>
                      <td className="py-1.5 px-2.5">#{r.trialNo}</td>
                      {exp.columns.map((c) => {
                        const v = r.data[c.key];
                        return (
                          <td key={c.key} className="py-1.5 px-2.5">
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
        </section>

        {/* Sample Calculation */}
        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            6. Specimen Calculations
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sampleOrRecordedCalc.steps.map((s, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-3 text-xs">
                <div className="font-semibold text-slate-800">{s.label}</div>
                <div className="font-mono text-[11px] text-slate-600 mt-1">{s.equation}</div>
                <div className="font-mono text-[11px] text-slate-500 mt-0.5">{s.substitution}</div>
                <div className="font-mono font-bold text-teal-700 mt-1">
                  = {s.result} {s.unit}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Graph */}
        {graph && chartData.length >= 2 && (
          <section className="print-break-inside-avoid">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
              7. Experimental Performance Graph — {graph.title}
            </h3>
            <div className="w-full h-[250px] border border-slate-200 rounded-lg p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey={graph.xKey} type="number" domain={['auto', 'auto']} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10 }} />
                  {graph.ySeries[1] && <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />}
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line yAxisId="left" type="monotone" dataKey={graph.ySeries[0].key} name={graph.ySeries[0].label} stroke={graph.ySeries[0].color} strokeWidth={2} />
                  {graph.ySeries[1] && (
                    <Line yAxisId="right" type="monotone" dataKey={graph.ySeries[1].key} name={graph.ySeries[1].label} stroke={graph.ySeries[1].color} strokeWidth={2} strokeDasharray="4 3" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Editable Conclusion */}
        <section className="print-break-inside-avoid">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            8. Results & Student Conclusion
          </h3>
          <p className="text-xs text-slate-600 mb-2">
            {sampleOrRecordedCalc.summaryNote}
          </p>
          <textarea
            rows={4}
            value={rec.conclusion}
            onChange={(e) => onUpdateConclusion(exp.id, e.target.value)}
            placeholder="Enter your experimental conclusion here before printing or saving as PDF..."
            className="no-print w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <p className="hidden print:block text-xs text-slate-800 leading-relaxed whitespace-pre-wrap border border-slate-200 rounded-lg p-3">
            {rec.conclusion.trim() ||
              'Experiment executed successfully; observed measurements match theoretical engineering behavior within model assumptions.'}
          </p>
        </section>

        {/* Viva Voce Key Reference */}
        <section className="print-break-before">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">
            9. Selected Viva Voce Questions
          </h3>
          <div className="space-y-2 text-xs">
            {exp.vivaQuestions.slice(0, 6).map((q, i) => (
              <div key={q.id} className="border-b border-slate-100 pb-2">
                <div className="font-semibold text-slate-900">
                  Q{i + 1}. {q.question}
                </div>
                <div className="text-slate-600 mt-0.5">{q.answer}</div>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
};
