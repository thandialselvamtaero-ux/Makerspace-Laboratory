import React, { useEffect, useState } from 'react';
import { CalculationOutput, SimParams } from '../../types/lab';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const SimMmawWelding: React.FC<Props> = ({ params, calc }) => {
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPulse((p) => (p + dt * 6) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const specimen = String(params.workpieceType ?? 'plate');
  const electrode = String(params.electrodeClass ?? 'E7018');
  const eDia = Number(params.electrodeDiameter ?? 3.15);
  const current = Number(calc.values.weldingCurrent ?? 115);
  const arcLen = Number(calc.values.arcLengthMm ?? 3.0);
  const arcV = Number(calc.values.arcVoltageV ?? 25.4);
  const angleDeg = Number(params.electrodeAngle ?? 75);
  const penetration = Number(calc.values.penetrationMm ?? 4.4);
  const beadWidth = Number(calc.values.beadWidthMm ?? 8.1);
  const hazWidth = Number(calc.values.hazWidthMm ?? 4.7);
  const heatInput = Number(calc.values.heatInputKjMm ?? 0.88);

  const arcGapPx = 8 + arcLen * 6;
  const flicker = 1 + Math.sin(pulse) * 0.12;
  const tiltDeg = 90 - angleDeg;

  const hasUndercut = calc.statusLabel.includes('Undercut');
  const hasPorosity = calc.statusLabel.includes('Porosity');
  const hasLackFusion = calc.statusLabel.includes('Lack of Fusion');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            MMAW / SMAW Arc Plasma & Macro-Etch Weld Penetration Analyzer
          </h4>
          <p className="text-xs text-slate-500">
            {electrode} (Ø{eDia} mm) on Carbon Steel {specimen === 'pipe' ? 'Pipe' : 'Plate'} · Drag Angle {angleDeg}°
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span>V_arc: <strong className="text-slate-900">{arcV.toFixed(1)} V</strong></span>
          <span>Penetration: <strong className="text-teal-700">{penetration.toFixed(2)} mm</strong></span>
          <span>HI: <strong className="text-slate-900">{heatInput.toFixed(2)} kJ/mm</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Live SMAW Electrode, Flux Coating, Arc & Slag Pool */}
        <svg viewBox="0 0 360 250" className="w-full h-auto bg-slate-900 rounded-lg border border-slate-800">
          {/* Shielding Gas Envelope */}
          <ellipse
            cx="175"
            cy={186 - arcGapPx * 0.4}
            rx={(26 + arcLen * 4) * flicker}
            ry={(18 + arcLen * 3) * flicker}
            fill="#38bdf8"
            fillOpacity={hasPorosity ? 0.12 : 0.25}
          />

          {/* Slag Crust & Solidified Weld Bead */}
          <path d="M 30 192 Q 95 184 165 190 L 165 200 L 30 200 Z" fill="#334155" stroke="#64748b" />
          <path d="M 30 196 Q 95 189 165 195 L 165 202 L 30 202 Z" fill="#94a3b8" />

          {/* Tilted Coated Electrode */}
          <g transform={`translate(175, ${188 - arcGapPx}) rotate(${tiltDeg})`}>
            {/* Flux Coating */}
            <rect x="-7" y="-140" width="14" height="135" rx="2" fill={electrode === 'E7018' ? '#cbd5e1' : '#94a3b8'} />
            {/* Steel Core Tip */}
            <rect x="-3.5" y="-8" width="7" height="10" fill="#f8fafc" />
          </g>

          {/* Arc Plasma Core */}
          <ellipse
            cx="175"
            cy={192 - arcGapPx * 0.45}
            rx={11 * flicker}
            ry={(arcGapPx * 0.55) * flicker}
            fill="#ffffff"
          />
          <ellipse
            cx="175"
            cy={192 - arcGapPx * 0.45}
            rx={18 * flicker}
            ry={(arcGapPx * 0.72) * flicker}
            fill="#38bdf8"
            fillOpacity="0.45"
          />

          {/* Carbon Steel Base Specimen */}
          {specimen === 'pipe' ? (
            <path d="M 20 200 Q 180 192 340 200 L 340 245 L 20 245 Z" fill="#475569" />
          ) : (
            <rect x="20" y="200" width="320" height="45" fill="#475569" />
          )}

          {/* Molten Weld Pool */}
          <ellipse cx="175" cy="201" rx={18 + beadWidth * 1.4} ry="7" fill="#f97316" />
          <ellipse cx="175" cy="201" rx={10 + beadWidth * 0.8} ry="3.5" fill="#fde047" />

          {/* Status Text */}
          <text x="16" y="24" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#e2e8f0">
            Current: {current} A · Arc Gap: {arcLen.toFixed(1)} mm
          </text>
          <text x="16" y="40" fontSize="10" fontFamily="JetBrains Mono, monospace" fill={calc.statusTone === 'nominal' ? '#5eead4' : '#fca5a5'}>
            {calc.statusLabel}
          </text>
        </svg>

        {/* Right: Cross-Sectional Macro-Etch Profile (Bead, Penetration, HAZ, Defects) */}
        <svg viewBox="0 0 360 250" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
          <text x="180" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f2942">
            Cross-Sectional Macro-Etch Weld Profile
          </text>

          {/* 12 mm Base Plate Cross-Section */}
          <rect x="40" y="95" width="280" height="105" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

          {/* Heat Affected Zone (HAZ) */}
          <path
            d={`M ${180 - (beadWidth * 6 + hazWidth * 5)} 95 Q 180 ${105 + penetration * 11 + hazWidth * 5} ${180 + (beadWidth * 6 + hazWidth * 5)} 95 Z`}
            fill="#f59e0b"
            fillOpacity="0.28"
            stroke="#d97706"
            strokeDasharray="4 3"
          />

          {/* Fused Weld Metal (Penetration + Crown) */}
          <path
            d={`M ${180 - beadWidth * 5.5} 95 Q 180 ${72} ${180 + beadWidth * 5.5} 95 Q 180 ${102 + penetration * 11} ${180 - beadWidth * 5.5} 95 Z`}
            fill="#0f2942"
            fillOpacity="0.82"
          />

          {/* Defect Visualizations */}
          {hasUndercut && (
            <>
              <circle cx={180 - beadWidth * 5.5} cy="96" r="4.5" fill="#f8fafc" stroke="#dc2626" strokeWidth="1.5" />
              <circle cx={180 + beadWidth * 5.5} cy="96" r="4.5" fill="#f8fafc" stroke="#dc2626" strokeWidth="1.5" />
            </>
          )}
          {hasPorosity && (
            <>
              <circle cx="168" cy="100" r="2.8" fill="#ffffff" />
              <circle cx="188" cy="96" r="3.2" fill="#ffffff" />
              <circle cx="179" cy="108" r="2.4" fill="#ffffff" />
            </>
          )}
          {hasLackFusion && (
            <line x1="165" y1="108" x2="195" y2="108" stroke="#dc2626" strokeWidth="2.5" />
          )}

          {/* Dimension Annotations */}
          <line x1={180 - beadWidth * 5.5} y1="62" x2={180 + beadWidth * 5.5} y2="62" stroke="#0f2942" strokeWidth="1" />
          <text x="180" y="56" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0f2942">
            Bead Width: {beadWidth.toFixed(1)} mm
          </text>

          <text x="180" y="224" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0d9488">
            Penetration: {penetration.toFixed(2)} mm · HAZ: {hazWidth.toFixed(2)} mm
          </text>
        </svg>
      </div>
    </div>
  );
};
