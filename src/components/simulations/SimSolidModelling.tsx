import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CalculationOutput, SimParams } from '../../types/lab';
import { ThreeSceneContext, ThreeViewport } from './ThreeViewport';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

type DisplayMode = 'shaded' | 'wireframe' | 'xray';

export const SimSolidModelling: React.FC<Props> = ({ params, calc }) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('shaded');
  const [selectedPart, setSelectedPart] = useState<{ name: string; detail: string } | null>(null);

  const template = String(params.partTemplate ?? 'flanged-housing');
  const material = String(params.cadMaterial ?? 'aluminum-6061');
  const outerD = Number(params.outerDiameter ?? 80);
  const boreD = Math.min(outerD - 10, Number(params.boreDiameter ?? 28));
  const height = Number(params.extrudeHeight ?? 36);
  const filletR = Number(params.filletRadius ?? 3);
  const boltCount = Number(params.boltHoles ?? 4);

  const refs = useRef<{
    modelGroup: THREE.Group;
    mat: THREE.MeshStandardMaterial;
    edgeMat: THREE.LineBasicMaterial;
  } | null>(null);

  const rebuildSolid = () => {
    const r = refs.current;
    if (!r) return;

    while (r.modelGroup.children.length > 0) {
      const ch = r.modelGroup.children.pop()!;
      if (ch instanceof THREE.Mesh || ch instanceof THREE.LineSegments) {
        ch.geometry.dispose();
      }
    }

    // Material color & PBR finish
    const matLookup: Record<string, { color: number; metalness: number; roughness: number }> = {
      'aluminum-6061': { color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 },
      'steel-1045': { color: 0x64748b, metalness: 0.9, roughness: 0.32 },
      'brass-c360': { color: 0xd97706, metalness: 0.92, roughness: 0.22 },
      'abs-polymer': { color: 0x0d9488, metalness: 0.08, roughness: 0.55 },
    };
    const mProps = matLookup[material] ?? matLookup['aluminum-6061'];
    r.mat.color.setHex(mProps.color);
    r.mat.metalness = mProps.metalness;
    r.mat.roughness = mProps.roughness;
    r.mat.wireframe = displayMode === 'wireframe';
    r.mat.transparent = displayMode === 'xray';
    r.mat.opacity = displayMode === 'xray' ? 0.45 : 1.0;

    // Normalize mm -> scene units (100 mm = 1.6 units)
    const s = 0.016;
    const rOut = (outerD / 2) * s;
    const rIn = (boreD / 2) * s;
    const h = height * s;
    const bev = Math.min(filletR * s * 0.45, h * 0.18, (rOut - rIn) * 0.25);

    const shape = new THREE.Shape();

    if (template === 'l-bracket') {
      const w = outerD * s;
      const thick = Math.max(0.14, rOut * 0.32);
      shape.moveTo(-w / 2, -w / 2);
      shape.lineTo(w / 2, -w / 2);
      shape.lineTo(w / 2, -w / 2 + thick);
      shape.lineTo(-w / 2 + thick, -w / 2 + thick);
      shape.lineTo(-w / 2 + thick, w / 2);
      shape.lineTo(-w / 2, w / 2);
      shape.closePath();
    } else if (template === 'spur-gear') {
      const teeth = 16;
      const rTip = rOut;
      const rRoot = rOut * 0.84;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
        const a2 = ((i + 0.48) / teeth) * Math.PI * 2;
        const a3 = ((i + 0.72) / teeth) * Math.PI * 2;
        if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
        else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
        shape.lineTo(Math.cos(a1) * rTip, Math.sin(a1) * rTip);
        shape.lineTo(Math.cos(a2) * rTip, Math.sin(a2) * rTip);
        shape.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
      }
      shape.closePath();
    } else {
      shape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    }

    // Central bore cut for circular parts
    if (template !== 'l-bracket') {
      const borePath = new THREE.Path();
      borePath.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      shape.holes.push(borePath);

      // Circular bolt hole pattern
      if (boltCount > 0) {
        const pcdR = (rOut + rIn) * 0.52;
        const holeR = Math.max(0.035, Math.min(0.11, (rOut - rIn) * 0.21));
        for (let i = 0; i < boltCount; i++) {
          const ang = (i / boltCount) * Math.PI * 2;
          const hp = new THREE.Path();
          hp.absarc(Math.cos(ang) * pcdR, Math.sin(ang) * pcdR, holeR, 0, Math.PI * 2, true);
          shape.holes.push(hp);
        }
      }
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: bev > 0.005,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 2,
      curveSegments: 36,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bev + 0.02, 0);

    const mesh = new THREE.Mesh(geo, r.mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      partName: `Parametric ${template.replace('-', ' ')}`,
      partDetail: `D=${outerD} mm, d=${boreD} mm, H=${height} mm, n=${boltCount} holes, Volume=${calc.values.volumeCm3} cm³, Mass=${calc.values.massG} g.`,
    };

    const edges = new THREE.EdgesGeometry(geo, 22);
    const edgeLines = new THREE.LineSegments(edges, r.edgeMat);
    edgeLines.visible = displayMode !== 'wireframe';

    r.modelGroup.add(mesh, edgeLines);

    // Add stepped hub shoulder for stepped-shaft template
    if (template === 'stepped-shaft') {
      const collarShape = new THREE.Shape();
      collarShape.absarc(0, 0, (rOut + rIn) * 0.52, 0, Math.PI * 2, false);
      const collarBore = new THREE.Path();
      collarBore.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      collarShape.holes.push(collarBore);
      const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
        depth: h * 0.75,
        bevelEnabled: true,
        bevelThickness: bev * 0.6,
        bevelSize: bev * 0.6,
        bevelSegments: 2,
        curveSegments: 32,
      });
      collarGeo.rotateX(-Math.PI / 2);
      collarGeo.translate(0, h + bev * 2 + 0.01, 0);
      const collarMesh = new THREE.Mesh(collarGeo, r.mat);
      collarMesh.userData = {
        partName: 'Stepped Boss Extrusion',
        partDetail: 'Secondary concentric boss feature constrained to primary datum face.',
      };
      r.modelGroup.add(collarMesh);
    }
  };

  useEffect(() => {
    rebuildSolid();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, material, outerD, boreD, height, filletR, boltCount, displayMode]);

  const handleInit = (ctx: ThreeSceneContext) => {
    const modelGroup = new THREE.Group();
    ctx.subjectGroup.add(modelGroup);

    // Coordinate Triad Helper
    const axes = new THREE.AxesHelper(1.1);
    axes.position.set(-1.3, 0.02, -1.3);
    ctx.subjectGroup.add(axes);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.25,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x0f2942,
      transparent: true,
      opacity: 0.45,
    });

    refs.current = { modelGroup, mat, edgeMat };
    rebuildSolid();
    ctx.setHoverTarget([modelGroup]);
  };

  return (
    <div className="flex flex-col gap-3">
      <ThreeViewport
        title={`Parametric 3D CAD Viewport (${template.replace('-', ' ')})`}
        onInitScene={handleInit}
        onSelectPart={setSelectedPart}
        selectedPart={selectedPart}
        dockContent={
          <div className="flex items-center gap-1">
            {(['shaded', 'wireframe', 'xray'] as DisplayMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDisplayMode(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  displayMode === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m === 'xray' ? 'X-Ray' : m}
              </button>
            ))}
          </div>
        }
      />

      {/* Parametric Feature Tree Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-700 font-mono">
          <span className="font-semibold text-slate-900">Feature Tree:</span>
          <span>1. Base Sketch (D={outerD}mm)</span>
          <span aria-hidden="true">→</span>
          <span>2. Boss Extrude (H={height}mm)</span>
          <span aria-hidden="true">→</span>
          <span>3. Cut Bore (d={boreD}mm)</span>
          <span aria-hidden="true">→</span>
          <span>4. Pattern ({boltCount}×)</span>
          <span aria-hidden="true">→</span>
          <span>5. Fillet (R={filletR}mm)</span>
        </div>
        <span className="font-mono tabular-nums text-teal-700 font-semibold">
          {Number(calc.values.volumeCm3 ?? 0).toFixed(2)} cm³ · {Number(calc.values.massG ?? 0).toFixed(1)} g
        </span>
      </div>
    </div>
  );
};
