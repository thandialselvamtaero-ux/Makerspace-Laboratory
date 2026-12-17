import React, { useEffect, useState } from 'react';
import { CalculationOutput, SimParams } from '../../types/lab';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const SimGmawPowerSource: React.FC<Props> = ({ params, calc }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * 2.4) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const voc = Number(calc.values.openCircuitVoltage ?? 28);
  const vArc = Number(calc.values.arcVoltageV ?? 23.1);
  const iArc = Number(calc.values.arcCurrentA ?? 195);
  const wfs = Number(calc.values.wireFeedSpeed ?? 7.5);
  const gas = String(params.shieldingGas ?? '75Ar-25CO2');
  const mode = String(calc.values.transferMode ?? 'Globular');
  const depRate = Number(calc.values.depositionRateKgH ?? 2.8);
  const heatInput = Number(calc.values.heatInputKjMm ?? 0.72);

  // CV load line SVG coordinates: X = 0..350 A -> 50..320 px; Y = 0..45 V -> 210..30 px
  const mapX = (amps: number) => 50 + (Math.min(350, Math.max(0, amps)) / 350) * 270;
  const mapY = (volts: number) => 210 - (Math.min(45, Math.max(0, volts)) / 45) * 180;

  const cvYStart = mapY(voc);
  const cvYEnd = mapY(Math.max(5, voc - 0.025 * 350));
  const opX = mapX(iArc);
  const opY = mapY(vArc);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            GMAW Constant-Voltage (CV) Power Source & Metal Transfer Visualizer
          </h4>
          <p className="text-xs text-slate-500">
            Shielding Gas: {gas} · Transfer Mode: <strong className="text-slate-800">{mode}</strong>
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="bg-slate-900 text-teal-300 px-2.5 py-1 rounded-md font-bold">
            {vArc.toFixed(1)} V
          </span>
          <span className="bg-slate-900 text-amber-300 px-2.5 py-1 rounded-md font-bold">
            {iArc.toFixed(1)} A
          </span>
          <span className="text-slate-700">HI: <strong>{heatInput.toFixed(2)} kJ/mm</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Live GMAW Nozzle & Molten Droplet Transfer Animation */}
        <svg viewBox="0 0 360 250" className="w-full h-auto bg-slate-900 rounded-lg border border-slate-800">
          {/* Shielding Gas Bell */}
          <path
            d="M 145 75 Q 115 160 95 205 L 265 205 Q 245 160 215 75 Z"
            fill="#38bdf8"
            fillOpacity="0.13"
            stroke="#38bdf8"
            strokeOpacity="0.35"
            strokeDasharray="4 4"
          />

          {/* Torch Copper Nozzle & Contact Tip */}
          <path d="M 142 15 L 218 15 L 210 78 L 150 78 Z" fill="#b45309" stroke="#f59e0b" strokeWidth="1.5" />
          <rect x="168" y="15" width="24" height="82" fill="#d97706" />
          {/* Wire Electrode */}
          <rect x="177" y="15" width="6" height="120" fill="#cbd5e1" />

          {/* Arc Plasma Cone */}
          <polygon
            points="178,134 150,205 210,205"
            fill="#38bdf8"
            fillOpacity={mode === 'Axial Spray' ? 0.55 : 0.38}
          />

          {/* Metal Transfer Droplets based on Transfer Mode */}
          {mode === 'Axial Spray' &&
            [0, 0.25, 0.5, 0.75].map((off, idx) => {
              const t = (phase + off) % 1;
              const y = 136 + t * 68;
              return <circle key={idx} cx={180 + (idx % 2 === 0 ? -1.5 : 1.5)} cy={y} r="3.2" fill="#fde047" />;
            })}

          {mode === 'Globular' && (
            <>
              <circle
                cx={180 + Math.sin(phase * Math.PI * 2) * 5}
                cy={138 + phase * 65}
                r="8.5"
                fill="#fbbf24"
              />
              <circle cx={196 + phase * 18} cy={175 - phase * 15} r="2.2" fill="#f97316" />
            </>
          )}

          {mode === 'Short-Circuiting' && (
            <ellipse
              cx="180"
              cy={phase < 0.45 ? 168 : 142}
              rx={phase < 0.45 ? 5.5 : 6.5}
              ry={phase < 0.45 ? 30 : 7}
              fill={phase < 0.45 ? '#fb923c' : '#fde047'}
            />
          )}

          {/* Base Carbon Steel Plate & Molten Weld Pool */}
          <rect x="20" y="205" width="320" height="35" fill="#475569" />
          <ellipse cx="180" cy="206" rx="46" ry="8" fill="#f97316" />
          <ellipse cx="180" cy="206" rx="28" ry="4" fill="#fde047" />

          {/* Labels */}
          <text x="16" y="24" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#e2e8f0">
            Transfer: {mode}
          </text>
          <text x="16" y="40" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#94a3b8">
            WFS: {wfs.toFixed(1)} m/min · {depRate.toFixed(2)} kg/h
          </text>
          <text x="275" y="195" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#7dd3fc">
            {gas}
          </text>
        </svg>

        {/* Right: CV vs CC Static Power Source Characteristic Curve */}
        <svg viewBox="0 0 360 250" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
          {/* Grid */}
          {[10, 20, 30, 40].map((v) => (
            <g key={v}>
              <line x1="50" y1={mapY(v)} x2="330" y2={mapY(v)} stroke="#e2e8f0" strokeWidth="1" />
              <text x="42" y={mapY(v) + 4} textAnchor="end" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#64748b">
                {v}V
              </text>
            </g>
          ))}
          {[100, 200, 300].map((a) => (
            <g key={a}>
              <line x1={mapX(a)} y1="30" x2={mapX(a)} y2="210" stroke="#e2e8f0" strokeWidth="1" />
              <text x={mapX(a)} y="226" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#64748b">
                {a}A
              </text>
            </g>
          ))}

          {/* Axes */}
          <line x1="50" y1="210" x2="335" y2="210" stroke="#334155" strokeWidth="1.5" />
          <line x1="50" y1="25" x2="50" y2="210" stroke="#334155" strokeWidth="1.5" />

          {/* Reference CC Drooper Curve (Dashed Comparison) */}
          <path d="M 50 40 Q 170 48 220 205" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 4" />
          <text x="208" y="135" fontSize="9" fill="#64748b">CC Reference</text>

          {/* Active CV Flat Characteristic Load Line */}
          <line x1="50" y1={cvYStart} x2="320" y2={cvYEnd} stroke="#0f2942" strokeWidth="2.5" />
          <text x="60" y={cvYStart - 8} fontSize="10" fontWeight="600" fill="#0f2942">
            CV Curve (V_oc = {voc.toFixed(1)} V)
          </text>

          {/* Operating Point Crosshairs */}
          <line x1={opX} y1="210" x2={opX} y2={opY} stroke="#0d9488" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="50" y1={opY} x2={opX} y2={opY} stroke="#0d9488" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={opX} cy={opY} r="5.5" fill="#0d9488" stroke="#ffffff" strokeWidth="1.5" />
          <text x={Math.min(245, opX + 8)} y={opY - 8} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#0d9488">
            ({iArc.toFixed(0)}A, {vArc.toFixed(1)}V)
          </text>

          <text x="190" y="242" textAnchor="middle" fontSize="10" fontWeight="600" fill="#334155">
            Arc Current (A)
          </text>
        </svg>
      </div>
    </div>
  );
};
