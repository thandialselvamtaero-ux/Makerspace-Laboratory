import React, { useState } from 'react';
import { CalculationOutput, SimParams } from '../../types/lab';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

const PPE_ITEMS = [
  { id: 'helmet', label: 'Auto-Darkening Helmet (ANSI Z87.1)' },
  { id: 'gloves', label: 'Leather Gauntlet Gloves' },
  { id: 'apron', label: 'Flame-Resistant Leather Apron' },
  { id: 'boots', label: 'Dielectric Safety Boots' },
  { id: 'ears', label: 'Earplugs / Spark Protection' },
];

export const SimWeldingSafety: React.FC<Props> = ({ params, calc }) => {
  const [checkedPpe, setCheckedPpe] = useState<string[]>(['helmet', 'gloves', 'apron', 'boots', 'ears']);

  const togglePpe = (id: string) => {
    setCheckedPpe((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const process = String(params.weldingProcess ?? 'SMAW');
  const current = Number(calc.values.arcCurrent ?? 120);
  const dist = Number(calc.values.operatorDistance ?? 0.6);
  const shade = Number(calc.values.helmetShade ?? 11);
  const recShade = Number(calc.values.recommendedShade ?? 10);
  const vent = Number(calc.values.ventilationFlow ?? 600);
  const fume = Number(calc.values.fumeConcMgM3 ?? 2.8);
  const irradiance = Number(calc.values.irradianceWm2 ?? 76);
  const eyeExp = Number(calc.values.transmittedWm2 ?? 4.0);

  const helmetX = 160 + dist * 240; // maps 0.3..1.5m into SVG coords
  const shadeOk = shade >= recShade;
  const fumeOk = fume <= 5.0;
  const allPpeOk = checkedPpe.length === PPE_ITEMS.length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Welding Bay Radiation, Ventilation & PPE Safety Simulation ({process})
          </h4>
          <p className="text-xs text-slate-500">
            Inverse-square UV/IR falloff · EN 379 filter attenuation · Local Exhaust Ventilation (TLV ≤ 5.0 mg/m³)
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span className={shadeOk ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
            Lens: Shade {shade} (Req {recShade}+)
          </span>
          <span className={fumeOk ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
            Fume: {fume.toFixed(2)} mg/m³
          </span>
        </div>
      </div>

      <svg viewBox="0 0 740 280" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
        <defs>
          <radialGradient id="arc-uv-cone" cx="0%" cy="50%" r="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#0284c7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Welding Table & Plate */}
        <rect x="65" y="210" width="230" height="16" rx="2" fill="#475569" />
        <rect x="95" y="226" width="14" height="44" fill="#64748b" />
        <rect x="255" y="226" width="14" height="44" fill="#64748b" />
        <rect x="115" y="198" width="95" height="12" fill="#94a3b8" stroke="#334155" />

        {/* Arc Origin Point */}
        <circle cx="160" cy="196" r="14" fill="#38bdf8" fillOpacity="0.35" />
        <circle cx="160" cy="196" r="6" fill="#ffffff" stroke="#0284c7" strokeWidth="2.5" />

        {/* Radiation Cone toward Operator */}
        <path
          d={`M 160 196 L ${helmetX - 18} 60 L ${helmetX - 18} 200 Z`}
          fill="url(#arc-uv-cone)"
        />

        {/* Local Exhaust Ventilation (LEV) Capture Hood */}
        <g>
          <path d="M 105 92 L 195 92 L 175 45 L 125 45 Z" fill="#0f2942" />
          <rect x="136" y="10" width="28" height="35" fill="#334155" />
          <text x="150" y="34" textAnchor="middle" fontSize="9" fill="#ffffff" fontFamily="JetBrains Mono, monospace">
            LEV
          </text>
          {/* Fume Plume Arrows scaled by ventilation */}
          <path
            d={`M 160 188 Q ${fumeOk ? 152 : 210} 140 ${fumeOk ? 150 : 285} ${fumeOk ? 96 : 112}`}
            fill="none"
            stroke={fumeOk ? '#0d9488' : '#dc2626'}
            strokeWidth="3"
            strokeDasharray="5 4"
          />
          <text x="150" y="112" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill={fumeOk ? '#0d9488' : '#dc2626'}>
            {vent} m³/h
          </text>
        </g>

        {/* Operator Helmet & Distance Vector */}
        <g transform={`translate(${helmetX}, 105)`}>
          <rect x="-24" y="-32" width="46" height="58" rx="12" fill="#1e293b" stroke={shadeOk ? '#0d9488' : '#dc2626'} strokeWidth="2.5" />
          <rect x="-22" y="-16" width="24" height="18" rx="3" fill={shade >= 11 ? '#0f172a' : '#065f46'} stroke="#94a3b8" />
          <text x="0" y="42" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0f172a">
            Shade {shade}
          </text>
        </g>

        {/* Distance Dimension Line */}
        <line x1="160" y1="246" x2={helmetX} y2="246" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 3" />
        <text x={(160 + helmetX) / 2} y="262" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#0f2942">
          d = {dist.toFixed(2)} m · E = {irradiance.toFixed(1)} W/m² · Eye = {eyeExp.toFixed(3)} mW/m²
        </text>
      </svg>

      {/* Interactive PPE Verification Strip */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-800">
            Pre-Weld PPE Readiness Checklist ({checkedPpe.length}/{PPE_ITEMS.length} verified)
          </span>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${allPpeOk && shadeOk && fumeOk ? 'text-emerald-700' : 'text-amber-700'}`}>
            {allPpeOk && shadeOk && fumeOk ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Cleared to Strike Arc ({current} A)
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" /> Safety Action Required
              </>
            )}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PPE_ITEMS.map((item) => {
            const active = checkedPpe.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePpe(item.id)}
                className={`text-left px-2.5 py-2 rounded-md border text-xs transition-colors flex items-center gap-2 ${
                  active
                    ? 'bg-white border-teal-500 text-slate-900 font-medium'
                    : 'bg-slate-100 border-slate-200 text-slate-500'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${active ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-400'}`}>
                  {active ? '✓' : ''}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
