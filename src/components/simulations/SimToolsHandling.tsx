import React from 'react';
import { CalculationOutput, SimParams } from '../../types/lab';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const SimToolsHandling: React.FC<Props> = ({ params, calc }) => {
  const mode = String(params.toolMode ?? 'torque-wrench');
  const force = Number(calc.values.appliedForce ?? 120);
  const arm = Number(calc.values.leverArm ?? 0.3);
  const angleDeg = Number(calc.values.gripAngle ?? 90);
  const boltDia = Number(calc.values.boltDiameter ?? 12);
  const rawDim = Number(calc.values.specimenDim ?? 24.64);
  const zeroErr = Number(calc.values.zeroError ?? 0.04);
  const torque = Number(calc.values.torqueNm ?? 36);
  const clamping = Number(calc.values.clampingForceN ?? 15000);
  const corrected = Number(calc.values.correctedDimMm ?? 24.6);

  if (mode === 'vernier-caliper') {
    const msr = Math.floor(rawDim);
    const vsr = Math.round((rawDim - msr) / 0.02) % 50;
    const jawOffsetPx = Math.min(260, Math.max(12, rawDim * 4.8));

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Precision Vernier Caliper Scale (Least Count = 0.02 mm)
            </h4>
            <p className="text-xs text-slate-500">
              Main scale in 1 mm increments · 50-division Vernier slider · Zero-error compensation active
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-slate-600">MSR: <strong className="text-slate-900">{msr} mm</strong></span>
            <span className="text-slate-600">VSR: <strong className="text-teal-700">{vsr} div</strong></span>
            <span className="text-slate-600">Corrected: <strong className="text-slate-900">{corrected.toFixed(2)} mm</strong></span>
          </div>
        </div>

        <svg viewBox="0 0 720 260" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
          {/* Fixed Main Beam */}
          <rect x="60" y="65" width="600" height="44" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          {/* Fixed External Jaw */}
          <path d="M 60 65 L 60 195 L 88 155 L 88 109 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
          {/* Fixed Internal Jaw */}
          <path d="M 60 65 L 60 22 L 80 42 L 80 65 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

          {/* Main Scale Graduations (0 to 55 mm) */}
          {Array.from({ length: 56 }).map((_, mm) => {
            const x = 92 + mm * 9.5;
            const isTen = mm % 10 === 0;
            const isFive = mm % 5 === 0;
            const h = isTen ? 16 : isFive ? 12 : 8;
            return (
              <g key={mm}>
                <line x1={x} y1={109 - h} x2={x} y2={109} stroke="#1e293b" strokeWidth={isTen ? 1.4 : 0.9} />
                {isTen && (
                  <text x={x} y="88" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0f172a">
                    {mm}
                  </text>
                )}
              </g>
            );
          })}

          {/* Specimen Block Measured Between Jaws */}
          <rect
            x="88"
            y="122"
            width={Math.max(8, jawOffsetPx * 0.88)}
            height="48"
            rx="2"
            fill="#0d9488"
            fillOpacity="0.22"
            stroke="#0d9488"
            strokeWidth="1.5"
          />
          <text
            x={88 + Math.max(8, jawOffsetPx * 0.88) / 2}
            y="150"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#0f2942"
          >
            {corrected.toFixed(2)} mm
          </text>

          {/* Sliding Vernier Carriage */}
          <g transform={`translate(${jawOffsetPx * 0.88}, 0)`}>
            <rect x="88" y="58" width="215" height="58" rx="3" fill="#ffffff" fillOpacity="0.92" stroke="#0f2942" strokeWidth="1.6" />
            {/* Movable External Jaw */}
            <path d="M 88 116 L 88 195 L 112 155 L 112 116 Z" fill="#94a3b8" stroke="#0f2942" strokeWidth="1.5" />
            {/* Movable Internal Jaw */}
            <path d="M 88 58 L 88 22 L 106 42 L 106 58 Z" fill="#94a3b8" stroke="#0f2942" strokeWidth="1.5" />
            {/* Thumb Lock Screw */}
            <rect x="180" y="48" width="16" height="10" rx="2" fill="#475569" />

            {/* Vernier 0..10 Scale Marks */}
            {Array.from({ length: 26 }).map((_, idx) => {
              const vx = 92 + idx * 7.6;
              const isMajor = idx % 5 === 0;
              return (
                <g key={idx}>
                  <line
                    x1={vx}
                    y1={109}
                    x2={vx}
                    y2={109 + (isMajor ? 14 : 9)}
                    stroke={idx === Math.round(vsr / 2) ? '#0d9488' : '#0f2942'}
                    strokeWidth={idx === Math.round(vsr / 2) ? 1.8 : 1}
                  />
                  {isMajor && (
                    <text x={vx} y="133" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#0f2942">
                      {idx / 2.5}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Magnified Zero-Error & Coincidence Readout Box */}
          <rect x="465" y="150" width="235" height="92" rx="6" fill="#ffffff" stroke="#cbd5e1" />
          <text x="480" y="172" fontSize="11" fontWeight="600" fill="#0f2942">
            Vernier Coincidence Readout
          </text>
          <text x="480" y="192" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#334155">
            Raw = {msr} + ({vsr} × 0.02) = {rawDim.toFixed(2)} mm
          </text>
          <text x="480" y="210" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#334155">
            Zero Error (e₀) = {zeroErr >= 0 ? `+${zeroErr.toFixed(2)}` : zeroErr.toFixed(2)} mm
          </text>
          <text x="480" y="230" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0d9488">
            True Dim = {corrected.toFixed(2)} mm
          </text>
        </svg>
      </div>
    );
  }

  // Torque Wrench Mechanics Visualization
  const wrenchLenPx = 150 + arm * 280;
  const angleRad = (angleDeg * Math.PI) / 180;
  const forceScalePx = 45 + (force / 300) * 95;
  const gripX = 160 + wrenchLenPx;
  const gripY = 145;
  const fx = gripX + forceScalePx * Math.cos(angleRad);
  const fy = gripY + forceScalePx * Math.sin(angleRad);
  const preloadRatio = Math.min(1, clamping / 38000);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Torque Wrench Lever Mechanics & Fastener Clamping Preload
          </h4>
          <p className="text-xs text-slate-500">
            ISO Metric M{boltDia} bolt · Pull angle θ = {angleDeg}° · Effective lever arm L = {arm.toFixed(2)} m
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-600">Torque: <strong className="text-slate-900">{torque.toFixed(2)} N·m</strong></span>
          <span className="text-slate-600">Clamp Load: <strong className="text-teal-700">{(clamping / 1000).toFixed(2)} kN</strong></span>
        </div>
      </div>

      <svg viewBox="0 0 720 275" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
        <defs>
          <marker id="arrow-force" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0d9488" />
          </marker>
          <marker id="arrow-perp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f2942" />
          </marker>
        </defs>

        {/* Steel Plate & Bolt Joint */}
        <rect x="75" y="100" width="140" height="90" rx="6" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
        <polygon
          points="160,118 183,131 183,159 160,172 137,159 137,131"
          fill="#64748b"
          stroke="#1e293b"
          strokeWidth="1.5"
        />
        <circle cx="160" cy="145" r="10" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />

        {/* Torque Wrench Ratchet Head & Beam */}
        <circle cx="160" cy="145" r="28" fill="none" stroke="#0f2942" strokeWidth="5" strokeDasharray="140 40" />
        <rect x="160" y="137" width={wrenchLenPx} height="16" rx="4" fill="#cbd5e1" stroke="#0f2942" strokeWidth="1.5" />
        {/* Knurled Ergonomic Grip */}
        <rect x={gripX - 58} y="133" width="68" height="24" rx="6" fill="#0f2942" />

        {/* Lever Arm Dimension Line */}
        <line x1="160" y1="86" x2={gripX} y2="86" stroke="#64748b" strokeWidth="1" strokeDasharray="4 3" />
        <line x1="160" y1="80" x2="160" y2="120" stroke="#64748b" strokeWidth="1" />
        <line x1={gripX} y1="80" x2={gripX} y2="132" stroke="#64748b" strokeWidth="1" />
        <text x={(160 + gripX) / 2} y="78" textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono, monospace" fill="#334155">
          Lever Arm L = {arm.toFixed(2)} m
        </text>

        {/* Applied Force Vector F at angle theta */}
        <line
          x1={gripX}
          y1={gripY}
          x2={fx}
          y2={fy}
          stroke="#0d9488"
          strokeWidth="3"
          markerEnd="url(#arrow-force)"
        />
        {/* Effective Perpendicular Component F*sin(theta) */}
        <line
          x1={gripX}
          y1={gripY}
          x2={gripX}
          y2={fy}
          stroke="#0f2942"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          markerEnd="url(#arrow-perp)"
        />

        {/* Angle Arc */}
        <text x={fx + 10} y={fy + 4} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0d9488">
          F = {force} N (θ = {angleDeg}°)
        </text>
        <text x={gripX - 8} y={fy + 14} textAnchor="end" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0f2942">
          F_eff = {(force * Math.sin(angleRad)).toFixed(1)} N
        </text>

        {/* Bolt Clamping Stress Meter */}
        <rect x="40" y="218" width="640" height="42" rx="6" fill="#ffffff" stroke="#cbd5e1" />
        <text x="56" y="238" fontSize="11" fontWeight="600" fill="#0f2942">
          M{boltDia} Bolt Clamping Preload
        </text>
        <rect x="235" y="229" width="320" height="14" rx="7" fill="#e2e8f0" />
        <rect
          x="235"
          y="229"
          width={Math.max(8, preloadRatio * 320)}
          height="14"
          rx="7"
          fill={calc.statusTone === 'critical' ? '#dc2626' : calc.statusTone === 'warning' ? '#d97706' : '#0d9488'}
        />
        <text x="570" y="240" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0f172a">
          {clamping.toFixed(0)} N ({calc.statusLabel})
        </text>
      </svg>
    </div>
  );
};
