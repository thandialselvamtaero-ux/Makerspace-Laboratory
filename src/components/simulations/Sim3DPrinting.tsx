import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { CalculationOutput, SimParams } from '../../types/lab';
import { ThreeSceneContext, ThreeViewport } from './ThreeViewport';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const Sim3DPrinting: React.FC<Props> = ({ params, calc }) => {
  const [playing, setPlaying] = useState(true);
  const [progressPct, setProgressPct] = useState(42);
  const [selectedPart, setSelectedPart] = useState<{ name: string; detail: string } | null>(null);

  const part = String(params.printPart ?? 'planetary-gear');
  const material = String(params.filamentMaterial ?? 'PLA');
  const layerH = Number(params.layerHeight ?? 0.20);
  const totalLayers = Number(calc.values.totalLayers ?? 80);

  const stateRef = useRef({
    playing: true,
    progress: 0.42,
    part,
    material,
    layerH,
    speed: Number(params.printSpeed ?? 60),
  });

  stateRef.current.playing = playing;
  stateRef.current.part = part;
  stateRef.current.material = material;
  stateRef.current.layerH = layerH;
  stateRef.current.speed = Number(params.printSpeed ?? 60);

  const sceneObjsRef = useRef<{
    printedMesh: THREE.Mesh;
    extruderHead: THREE.Group;
    xBridge: THREE.Group;
    partMat: THREE.MeshStandardMaterial;
    clipPlane: THREE.Plane;
    maxPartH: number;
  } | null>(null);

  const rebuildPartGeometry = () => {
    const o = sceneObjsRef.current;
    if (!o) return;
    o.printedMesh.geometry.dispose();

    const matColors: Record<string, number> = {
      PLA: 0x0d9488,
      PETG: 0x0284c7,
      ABS: 0xd97706,
    };
    o.partMat.color.setHex(matColors[material] ?? 0x0d9488);

    let geo: THREE.BufferGeometry;
    let maxH = 0.72;

    if (part === 'calibration-cube') {
      maxH = 0.75;
      geo = new THREE.BoxGeometry(0.75, maxH, 0.75);
      geo.translate(0, maxH / 2 + 0.08, 0);
    } else if (part === 'cylinder-bush') {
      maxH = 0.95;
      const sh = new THREE.Shape();
      sh.absarc(0, 0, 0.42, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
      sh.holes.push(hole);
      geo = new THREE.ExtrudeGeometry(sh, { depth: maxH, bevelEnabled: false, curveSegments: 32 });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0.08, 0);
    } else if (part === 'mounting-bracket') {
      maxH = 1.05;
      const sh = new THREE.Shape();
      sh.moveTo(-0.55, 0);
      sh.lineTo(0.55, 0);
      sh.lineTo(0.55, 0.22);
      sh.lineTo(-0.33, 0.22);
      sh.lineTo(-0.33, maxH);
      sh.lineTo(-0.55, maxH);
      sh.closePath();
      geo = new THREE.ExtrudeGeometry(sh, { depth: 0.58, bevelEnabled: false });
      geo.translate(0, 0.08, -0.29);
    } else {
      // planetary-gear
      maxH = 0.58;
      const sh = new THREE.Shape();
      const teeth = 14;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
        const a2 = ((i + 0.48) / teeth) * Math.PI * 2;
        const a3 = ((i + 0.72) / teeth) * Math.PI * 2;
        if (i === 0) sh.moveTo(Math.cos(a0) * 0.48, Math.sin(a0) * 0.48);
        else sh.lineTo(Math.cos(a0) * 0.48, Math.sin(a0) * 0.48);
        sh.lineTo(Math.cos(a1) * 0.58, Math.sin(a1) * 0.58);
        sh.lineTo(Math.cos(a2) * 0.58, Math.sin(a2) * 0.58);
        sh.lineTo(Math.cos(a3) * 0.48, Math.sin(a3) * 0.48);
      }
      sh.closePath();
      const bore = new THREE.Path();
      bore.absarc(0, 0, 0.18, 0, Math.PI * 2, true);
      sh.holes.push(bore);
      geo = new THREE.ExtrudeGeometry(sh, { depth: maxH, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0.08, 0);
    }

    o.printedMesh.geometry = geo;
    o.maxPartH = maxH;
    o.printedMesh.userData = {
      partName: `FDM Printed ${part.replace('-', ' ')}`,
      partDetail: `Material: ${material} · Layer height ${layerH.toFixed(2)} mm · ${totalLayers} slices.`,
    };
  };

  useEffect(() => {
    rebuildPartGeometry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part, material, layerH]);

  const handleInit = (ctx: ThreeSceneContext) => {
    ctx.renderer.localClippingEnabled = true;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.2, metalness: 0.92 });
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.5);

    const partMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.48,
      metalness: 0.1,
      clippingPlanes: [clipPlane],
      clipShadows: true,
      side: THREE.DoubleSide,
    });

    // Heated PEI Build Plate
    const buildBed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 2.1), bedMat);
    buildBed.position.y = 0.04;
    buildBed.receiveShadow = true;
    buildBed.userData = {
      partName: 'Heated PEI Build Plate',
      partDetail: `Set to ${params.bedTemp}°C for uniform first-layer polymer adhesion.`,
    };
    ctx.subjectGroup.add(buildBed);

    // Gantry Vertical Uprights & Top Crossbar
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.12), frameMat);
    leftPost.position.set(-1.15, 1.1, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.12), frameMat);
    rightPost.position.set(1.15, 1.1, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.12), frameMat);
    topBar.position.set(0, 2.2, 0);
    ctx.subjectGroup.add(leftPost, rightPost, topBar);

    // Z-Axis Moving X-Bridge
    const xBridge = new THREE.Group();
    const xRail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), frameMat);
    xBridge.add(xRail);
    xBridge.position.y = 0.7;
    ctx.subjectGroup.add(xBridge);

    // Extruder Hotend Carriage
    const extruderHead = new THREE.Group();
    extruderHead.userData = {
      partName: 'Direct-Drive Hotend & Brass 0.4 mm Nozzle',
      partDetail: `Heated to ${params.nozzleTemp}°C; liquefies 1.75 mm filament at ${calc.values.flowRateMm3s} mm³/s.`,
    };
    const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), frameMat);
    heatsink.position.y = 0.22;
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 16), brassMat);
    nozzle.rotation.x = Math.PI;
    nozzle.position.y = 0.04;
    extruderHead.add(heatsink, nozzle);
    xBridge.add(extruderHead);

    // Printed Part Mesh
    const printedMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), partMat);
    printedMesh.castShadow = !ctx.isSoftwareGl;
    ctx.subjectGroup.add(printedMesh);

    sceneObjsRef.current = {
      printedMesh,
      extruderHead,
      xBridge,
      partMat,
      clipPlane,
      maxPartH: 0.58,
    };

    rebuildPartGeometry();
    ctx.setHoverTarget([buildBed, extruderHead, printedMesh]);
  };

  const handleUpdate = (_ctx: ThreeSceneContext, delta: number, elapsed: number) => {
    const o = sceneObjsRef.current;
    if (!o) return;

    if (stateRef.current.playing) {
      const rate = (stateRef.current.speed / 60) * 0.09;
      stateRef.current.progress += rate * delta;
      if (stateRef.current.progress > 1) stateRef.current.progress = 0.05;
      setProgressPct(Math.round(stateRef.current.progress * 100));
    }

    const p = stateRef.current.progress;
    const sliceY = 0.08 + p * o.maxPartH;
    o.clipPlane.constant = sliceY;
    o.xBridge.position.y = sliceY + 0.02;

    if (stateRef.current.playing) {
      const r = 0.35;
      o.extruderHead.position.x = Math.cos(elapsed * 4.5) * r;
      o.extruderHead.position.z = Math.sin(elapsed * 4.5) * r;
    }
  };

  const currentLayer = Math.max(1, Math.round((progressPct / 100) * totalLayers));

  return (
    <div className="flex flex-col gap-3">
      <ThreeViewport
        title={`FDM 3D Printer Slicer Simulation (${material} · ${layerH.toFixed(2)} mm)`}
        onInitScene={handleInit}
        onUpdateScene={handleUpdate}
        onSelectPart={setSelectedPart}
        selectedPart={selectedPart}
        dockContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Print'}
            </button>
            <button
              type="button"
              onClick={() => {
                stateRef.current.progress = 0.05;
                setProgressPct(5);
              }}
              className="p-1 text-slate-600 hover:bg-slate-100 rounded-md"
              title="Restart Layer 1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-2 pl-1">
              <span className="text-[11px] font-mono text-slate-600 whitespace-nowrap tabular-nums">
                Layer {currentLayer}/{totalLayers}
              </span>
              <input
                type="range"
                min={5}
                max={100}
                value={progressPct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPlaying(false);
                  stateRef.current.progress = val / 100;
                  setProgressPct(val);
                }}
                className="lab-slider w-24"
                aria-label="Print Layer Progress"
              />
            </div>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums text-slate-700">
        <span>Nozzle: <strong>{params.nozzleTemp}°C</strong> · Bed: <strong>{params.bedTemp}°C</strong></span>
        <span>Flow: <strong>{calc.values.flowRateMm3s} mm³/s</strong> · Filament: <strong className="text-teal-700">{calc.values.filamentMassG} g ({calc.values.filamentLengthM} m)</strong> · Est. Time: <strong>{calc.values.printTimeMin} min</strong></span>
      </div>
    </div>
  );
};
