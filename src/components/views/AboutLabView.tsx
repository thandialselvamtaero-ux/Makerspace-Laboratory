import React from 'react';
import { Info, ShieldCheck, Layers } from 'lucide-react';

export const AboutLabView: React.FC = () => {
  return (
    <div className="flex flex-col gap-5 max-w-5xl">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="text-xs font-medium text-teal-700 mb-1">
          Department of Mechanical & Manufacturing Engineering
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          About the Makerspace Virtual Laboratory
        </h1>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          The Makerspace Virtual Laboratory is designed for undergraduate and diploma engineering students to master workshop tooling, domestic appliance servicing, bicycle drivetrain mechanics, arc welding physics, parametric 3D CAD solid modelling, additive manufacturing (FDM), and CNC wood routing prior to or alongside physical workshop sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <Layers className="w-5 h-5 text-teal-700 mb-2" />
          <h2 className="text-sm font-bold text-slate-900">
            12-Step Standardized Workflow
          </h2>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Every experiment follows a disciplined engineering sequence: Introduction, Objectives, Theory, Apparatus, Procedure, Interactive Simulation, Observation Table, Analytical Calculations, Recharts Graphs, Results, Editable Conclusion, and Viva Voce.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <Info className="w-5 h-5 text-slate-800 mb-2" />
          <h2 className="text-sm font-bold text-slate-900">
            Mathematical Model Transparency
          </h2>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Simulations combine real-time Three.js 3D mechanical models and interactive 2D SVG apparatus with closed-form SI engineering equations and empirical calibration curves. They are simplified educational models—not full CFD, FEA, or physical shop substitutes.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <ShieldCheck className="w-5 h-5 text-emerald-700 mb-2" />
          <h2 className="text-sm font-bold text-slate-900">
            Session Persistence & Export
          </h2>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Observation tables, student profile metadata, conclusions, completion status, and viva progress persist locally in browser storage. Datasets export directly to CSV and A4-formatted PDF reports via browser Print.
          </p>
        </div>
      </div>
    </div>
  );
};
