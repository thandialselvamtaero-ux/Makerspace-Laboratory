import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { CalculationOutput, SimParams } from '../../types/lab';
import { ThreeSceneContext, ThreeViewport } from './ThreeViewport';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

function getToolpathPoints(pattern: string): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 2;
    if (pattern === 'star-pocket') {
      const r = 0.42 + 0.16 * Math.cos(5 * ang);
      pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.34, Math.sin(ang) * r));
    } else if (pattern === 'contour-gear') {
      const r = 0.48 + 0.08 * Math.sign(Math.sin(10 * ang));
      pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.34, Math.sin(ang) * r));
    } else if (pattern === 'relief-wave') {
      const row = Math.floor(t * 8);
      const frac = (t * 8) % 1;
      const x = (row % 2 === 0 ? frac : 1 - frac) * 1.4 - 0.7;
      const z = (row / 7) * 1.1 - 0.55;
      const y = 0.34 + Math.sin(x * 4) * 0.04;
      pts.push(new THREE.Vector3(x, y, z));
    } else {
      // slot-tenon rectangular pocket spiral
      const s = 0.55 - t * 0.3;
      const seg = (i % 40) / 40;
      const side = Math.floor((i % 160) / 40);
      let x = 0;
      let z = 0;
      if (side === 0) { x = -s + seg * 2 * s; z = -s * 0.6; }
      else if (side === 1) { x = s; z = -s * 0.6 + seg * 1.2 * s; }
      else if (side === 2) { x = s - seg * 2 * s; z = s * 0.6; }
      else { x = -s; z = s * 0.6 - seg * 1.2 * s; }
      pts.push(new THREE.Vector3(x, 0.34, z));
    }
  }
  return pts;
}

function createWoodTexture(species: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const baseMap: Record<string, [string, string]> = {
    pine: ['#e6c594', '#c99e63'],
    mdf: ['#b89872', '#a5845d'],
    birch: ['#eddcc0', '#d8bf96'],
    teak: ['#8c5832', '#61391c'],
  };
  const [c1, c2] = baseMap[species] ?? baseMap.teak;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);

  if (species !== 'mdf') {
    ctx.strokeStyle = c2;
    for (let y = 0; y < 256; y += 5) {
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const dy = Math.sin(x * 0.04 + y * 0.1) * 3;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SimWoodCnc: React.FC<Props> = ({ params, calc }) => {
  const [cutting, setCutting] = useState(true);
  const [progressPct, setProgressPct] = useState(50);
  const [selectedPart, setSelectedPart] = useState<{ name: string; detail: string } | null>(null);

  const pattern = String(params.cncPattern ?? 'star-pocket');
  const wood = String(params.woodSpecies ?? 'teak');
  const rpm = Number(params.spindleRpm ?? 16000);
  const feed = Number(params.feedRate ?? 2000);
  const cutterDia = Number(params.cutterDiameter ?? 6);

  const stateRef = useRef({
    cutting: true,
    progress: 0.5,
    feed,
    rpm,
    pts: getToolpathPoints(pattern),
  });

  stateRef.current.cutting = cutting;
  stateRef.current.feed = feed;
  stateRef.current.rpm = rpm;

  const objsRef = useRef<{
    woodBlock: THREE.Mesh;
    woodMat: THREE.MeshStandardMaterial;
    gantryBeam: THREE.Group;
    spindleGroup: THREE.Group;
    endMill: THREE.Mesh;
    toolpathLine: THREE.Line;
    carvedGroove: THREE.Mesh | null;
    subjectGroup: THREE.Group;
  } | null>(null);

  useEffect(() => {
    const o = objsRef.current;
    if (!o) return;
    const pts = getToolpathPoints(pattern);
    stateRef.current.pts = pts;

    o.toolpathLine.geometry.dispose();
    o.toolpathLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);

    if (o.carvedGroove) {
      o.subjectGroup.remove(o.carvedGroove);
      o.carvedGroove.geometry.dispose();
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 120, Math.max(0.018, cutterDia * 0.0045), 8, false);
    const grooveMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.85 });
    const groove = new THREE.Mesh(tubeGeo, grooveMat);
    groove.position.y = -0.02;
    o.subjectGroup.add(groove);
    o.carvedGroove = groove;

    const newTex = createWoodTexture(wood);
    o.woodMat.map?.dispose();
    o.woodMat.map = newTex;
    o.woodMat.needsUpdate = true;

    const bitScale = cutterDia / 6;
    o.endMill.scale.set(bitScale, 1, bitScale);
  }, [pattern, wood, cutterDia]);

  const handleInit = (ctx: ThreeSceneContext) => {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.78 });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 });
    const spindleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 });
    const carbideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.96 });

    // T-Slot Spoilboard Bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 2.0), bedMat);
    bed.position.y = 0.05;
    bed.receiveShadow = true;
    bed.userData = {
      partName: 'T-Slot Aluminum Bed & Spoilboard',
      partDetail: 'Flat datum surface with sacrificial MDF layer and hold-down clamps outside toolpath bounds.',
    };
    ctx.subjectGroup.add(bed);

    // Timber Stock Workpiece
    const woodTex = createWoodTexture(wood);
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 });
    const woodBlock = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.45), woodMat);
    woodBlock.position.y = 0.21;
    woodBlock.castShadow = !ctx.isSoftwareGl;
    woodBlock.receiveShadow = true;
    woodBlock.userData = {
      partName: `Timber Stock (${wood})`,
      partDetail: `Clamped rigidly at G54 Work Origin; cut depth a_p = ${params.depthOfCut} mm.`,
    };
    ctx.subjectGroup.add(woodBlock);

    // Moving Y-Gantry Bridge
    const gantryBeam = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), frameMat);
    beam.position.y = 1.15;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.14), frameMat);
    postL.position.set(-1.12, 0.6, 0);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.14), frameMat);
    postR.position.set(1.12, 0.6, 0);
    gantryBeam.add(beam, postL, postR);
    ctx.subjectGroup.add(gantryBeam);

    // 1.5 kW VFD Spindle & Carbide End Mill
    const spindleGroup = new THREE.Group();
    spindleGroup.userData = {
      partName: `1.5 kW VFD Spindle & Ø${cutterDia}mm End Mill`,
      partDetail: `Running at ${rpm} RPM, Feed ${feed} mm/min (Chip load ${calc.values.chipLoadMm} mm/tooth).`,
    };
    const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.55, 24), spindleMat);
    motorBody.position.y = 0.45;
    const collet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 6), frameMat);
    collet.position.y = 0.14;
    const endMill = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 16), carbideMat);
    endMill.position.y = 0.01;
    spindleGroup.add(motorBody, collet, endMill);
    spindleGroup.position.set(0, 0.45, 0);
    ctx.subjectGroup.add(spindleGroup);

    // Toolpath Overlay Line
    const pts = getToolpathPoints(pattern);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const toolpathLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0x0d9488 })
    );
    ctx.subjectGroup.add(toolpathLine);

    // Carved Groove Tube
    const curve = new THREE.CatmullRomCurve3(pts);
    const grooveGeo = new THREE.TubeGeometry(curve, 120, Math.max(0.018, cutterDia * 0.0045), 8, false);
    const carvedGroove = new THREE.Mesh(
      grooveGeo,
      new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.85 })
    );
    carvedGroove.position.y = -0.02;
    ctx.subjectGroup.add(carvedGroove);

    objsRef.current = {
      woodBlock,
      woodMat,
      gantryBeam,
      spindleGroup,
      endMill,
      toolpathLine,
      carvedGroove,
      subjectGroup: ctx.subjectGroup,
    };

    ctx.setHoverTarget([bed, woodBlock, spindleGroup]);
  };

  const handleUpdate = (_ctx: ThreeSceneContext, delta: number) => {
    const o = objsRef.current;
    if (!o) return;

    if (stateRef.current.cutting) {
      const rate = (stateRef.current.feed / 2000) * 0.14;
      stateRef.current.progress += rate * delta;
      if (stateRef.current.progress > 1) stateRef.current.progress = 0;
      setProgressPct(Math.round(stateRef.current.progress * 100));
    }

    const pts = stateRef.current.pts;
    const idx = Math.min(pts.length - 1, Math.floor(stateRef.current.progress * (pts.length - 1)));
    const pt = pts[idx];
    if (pt) {
      o.spindleGroup.position.x = pt.x;
      o.spindleGroup.position.z = pt.z;
      o.spindleGroup.position.y = pt.y + 0.08;
      o.gantryBeam.position.z = pt.z;
    }

    // Spin carbide end mill
    const spinSpeed = stateRef.current.cutting ? Math.min(25, stateRef.current.rpm / 900) : 0;
    o.endMill.rotation.y += spinSpeed * delta;
  };

  return (
    <div className="flex flex-col gap-3">
      <ThreeViewport
        title={`3-Axis Wood CNC Router (${wood.toUpperCase()} · ${pattern.replace('-', ' ')})`}
        onInitScene={handleInit}
        onUpdateScene={handleUpdate}
        onSelectPart={setSelectedPart}
        selectedPart={selectedPart}
        dockContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCutting((c) => !c)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
            >
              {cutting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {cutting ? 'Feed Hold' : 'Cycle Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                stateRef.current.progress = 0;
                setProgressPct(0);
              }}
              className="p-1 text-slate-600 hover:bg-slate-100 rounded-md"
              title="Return to G54 Origin"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={progressPct}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCutting(false);
                stateRef.current.progress = val / 100;
                setProgressPct(val);
              }}
              className="lab-slider w-24"
              aria-label="G-Code Toolpath Progress"
            />
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-slate-700">
        <span>Chip Load (f_z): <strong className="text-slate-900">{Number(calc.values.chipLoadMm ?? 0).toFixed(4)} mm/tooth</strong></span>
        <span>MRR: <strong className="text-teal-700">{calc.values.mrrCm3Min} cm³/min</strong> · Cut Power: <strong>{calc.values.cuttingPowerW} W</strong> · Passes: <strong>{calc.values.depthPasses}</strong></span>
      </div>
    </div>
  );
};
