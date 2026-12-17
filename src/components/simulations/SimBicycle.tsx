import React, { useEffect, useRef, useState } from 'react';
import { CalculationOutput, SimParams } from '../../types/lab';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

const BICYCLE_PARTS: Record<string, { title: string; detail: string }> = {
  crankset: {
    title: 'Bottom Bracket & Crankset',
    detail: 'Square-taper or Hollowtech spindle bearings convert rider pedal force into rotational chainring torque. Left pedal uses reverse left-hand thread.',
  },
  rearHub: {
    title: 'Rear Wheel Hub, Freehub & Cassette',
    detail: 'Cup-and-cone ball bearings adjusted with 15 mm cone wrenches; ratchet freehub transmits forward drive and coasts smoothly.',
  },
  frontWheel: {
    title: 'Front Wheel & V-Brake Caliper',
    detail: '32/36 tangentially laced spokes carry radial and braking loads. Rim brake pads must align squarely on the aluminum braking track.',
  },
  headset: {
    title: 'Threaded / Threadless Headset & Stem',
    detail: 'Upper and lower angular-contact bearing races allow zero-play steering rotation; stem bolts torque to 5–6 N·m.',
  },
  derailleur: {
    title: 'Rear Derailleur & Roller Chain',
    detail: 'Guides 1/2" × 3/32" chain across cassette cogs using H/L limit screws and B-tension adjustment.',
  },
};

export const SimBicycle: React.FC<Props> = ({ params, calc }) => {
  const [selectedPartKey, setSelectedPartKey] = useState<string | null>(null);
  const [crankAngle, setCrankAngle] = useState(0);

  const explode = Number(params.explodePct ?? 0) / 100;
  const chainring = Number(calc.values.chainringTeeth ?? 44);
  const cassette = Number(calc.values.cassetteTeeth ?? 16);
  const cadence = Number(calc.values.cadenceRpm ?? 75);
  const gearRatio = Number(calc.values.gearRatio ?? 2.75);
  const speedKmh = Number(calc.values.speedKmh ?? 25.7);
  const wheelTorque = Number(calc.values.wheelTorqueNm ?? 11.1);

  const reqRef = useRef<number>(0);
  const cadenceRef = useRef(cadence);
  cadenceRef.current = cadence;

  useEffect(() => {
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Visual angular speed proportional to cadence
      const degPerSec = (cadenceRef.current / 60) * 360 * 0.45;
      setCrankAngle((a) => (a + degPerSec * dt) % 3600);
      reqRef.current = requestAnimationFrame(step);
    };
    reqRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(reqRef.current);
  }, []);

  const wheelAngle = crankAngle * gearRatio;
  const chainringR = 20 + ((chainring - 28) / 26) * 18;
  const cassetteR = 9 + ((cassette - 11) / 23) * 14;

  const frontShiftX = explode * 65;
  const rearShiftX = -explode * 65;
  const stemShiftY = -explode * 42;
  const crankShiftY = explode * 45;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Interactive Bicycle Drivetrain Kinematics & Exploded Sub-Assemblies
          </h4>
          <p className="text-xs text-slate-500">
            Click highlighted assemblies (Headset, Front Wheel, Crankset, Rear Hub, Derailleur) to inspect servicing sequence
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span>GR: <strong className="text-slate-900">{gearRatio.toFixed(2)}:1</strong></span>
          <span>Speed: <strong className="text-teal-700">{speedKmh.toFixed(1)} km/h</strong></span>
          <span>Wheel Torque: <strong className="text-slate-900">{wheelTorque.toFixed(2)} N·m</strong></span>
        </div>
      </div>

      <svg viewBox="0 0 760 330" className="w-full h-auto bg-slate-50 rounded-lg border border-slate-200">
        {/* Ground Reference Line */}
        <line x1="20" y1="295" x2="740" y2="295" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* Rear Wheel Assembly */}
        <g
          transform={`translate(${185 + rearShiftX}, 205)`}
          className="cursor-pointer"
          onClick={() => setSelectedPartKey('rearHub')}
        >
          <circle r="86" fill="none" stroke="#1e293b" strokeWidth="8" />
          <circle r="79" fill="none" stroke="#94a3b8" strokeWidth="3" />
          {/* Rotating Spokes */}
          <g transform={`rotate(${wheelAngle})`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={i}
                x1="0"
                y1="0"
                x2={Math.cos((i * Math.PI) / 6) * 78}
                y2={Math.sin((i * Math.PI) / 6) * 78}
                stroke="#94a3b8"
                strokeWidth="1.2"
              />
            ))}
          </g>
          {/* Cassette Sprocket */}
          <circle r={cassetteR} fill="#475569" stroke="#0f2942" strokeWidth="2" />
          <circle r="6" fill="#e2e8f0" />
          <text x="0" y="106" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#334155">
            Rear {cassette}T ({(cadence * gearRatio).toFixed(0)} RPM)
          </text>
        </g>

        {/* Front Wheel Assembly */}
        <g
          transform={`translate(${565 + frontShiftX}, 205)`}
          className="cursor-pointer"
          onClick={() => setSelectedPartKey('frontWheel')}
        >
          <circle r="86" fill="none" stroke="#1e293b" strokeWidth="8" />
          <circle r="79" fill="none" stroke="#94a3b8" strokeWidth="3" />
          <g transform={`rotate(${wheelAngle})`}>
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={i}
                x1="0"
                y1="0"
                x2={Math.cos((i * Math.PI) / 6) * 78}
                y2={Math.sin((i * Math.PI) / 6) * 78}
                stroke="#94a3b8"
                strokeWidth="1.2"
              />
            ))}
          </g>
          <circle r="8" fill="#0f2942" />
          <text x="0" y="106" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#334155">
            Front Wheel & Brake Track
          </text>
        </g>

        {/* Diamond Tubular Frame */}
        <g stroke="#0f2942" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Seat tube, Top tube, Down tube, Chainstays, Seatstays */}
          <line x1="185" y1="205" x2="345" y2="210" />
          <line x1="185" y1="205" x2="295" y2="105" />
          <line x1="345" y1="210" x2="295" y2="105" />
          <line x1="295" y1="105" x2="480" y2="92" />
          <line x1="345" y1="210" x2="485" y2="112" />
          {/* Fork */}
          <line x1="480" y1="92" x2="565" y2="205" stroke="#0d9488" strokeWidth="7" />
        </g>

        {/* Saddle & Seatpost */}
        <g transform={`translate(0, ${stemShiftY * 0.8})`}>
          <line x1="295" y1="105" x2="282" y2="66" stroke="#475569" strokeWidth="6" />
          <path d="M 252 64 Q 282 58 312 66 Q 290 74 252 68 Z" fill="#1e293b" />
        </g>

        {/* Headset & Handlebar Stem */}
        <g
          transform={`translate(0, ${stemShiftY})`}
          className="cursor-pointer"
          onClick={() => setSelectedPartKey('headset')}
        >
          <line x1="480" y1="92" x2="466" y2="55" stroke="#475569" strokeWidth="7" />
          <path d="M 466 55 L 502 55 Q 524 55 524 72" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
          <circle cx="480" cy="92" r="8" fill="#0d9488" />
        </g>

        {/* Roller Chain Loop (when not exploded) */}
        {explode < 0.15 && (
          <g fill="none" stroke="#0d9488" strokeWidth="3" strokeDasharray="6 4">
            <line x1="185" y1={205 - cassetteR} x2="345" y2={210 - chainringR} />
            <line x1="185" y1={205 + cassetteR} x2="345" y2={210 + chainringR} />
          </g>
        )}

        {/* Crankset & Chainring */}
        <g
          transform={`translate(345, ${210 + crankShiftY})`}
          className="cursor-pointer"
          onClick={() => setSelectedPartKey('crankset')}
        >
          <circle r={chainringR} fill="#0f2942" fillOpacity="0.18" stroke="#0f2942" strokeWidth="3" />
          <g transform={`rotate(${crankAngle})`}>
            <line x1="0" y1="0" x2="0" y2="-46" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
            <rect x="-11" y="-50" width="22" height="7" rx="2" fill="#0d9488" />
            <line x1="0" y1="0" x2="0" y2="46" stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle r="7" fill="#cbd5e1" stroke="#0f2942" strokeWidth="2" />
          <text x="0" y={chainringR + 18} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#0f2942">
            Chainring {chainring}T ({cadence} RPM)
          </text>
        </g>

        {/* Derailleur Cage */}
        <g
          transform={`translate(${185 + rearShiftX}, 235)`}
          className="cursor-pointer"
          onClick={() => setSelectedPartKey('derailleur')}
        >
          <rect x="-7" y="-8" width="14" height="24" rx="4" fill="#0d9488" />
          <circle cx="0" cy="14" r="5" fill="#1e293b" />
        </g>
      </svg>

      {selectedPartKey && BICYCLE_PARTS[selectedPartKey] && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-3">
          <div>
            <h5 className="text-xs font-bold text-slate-900">{BICYCLE_PARTS[selectedPartKey].title}</h5>
            <p className="text-xs text-slate-600 mt-0.5">{BICYCLE_PARTS[selectedPartKey].detail}</p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPartKey(null)}
            className="text-xs text-slate-500 hover:text-slate-900 px-2 py-0.5"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};
