import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CalculationOutput, SimParams } from '../../types/lab';
import { ThreeSceneContext, ThreeViewport } from './ThreeViewport';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const SimJointGroove: React.FC<Props> = ({ params, calc }) => {
  const [showBead, setShowBead] = useState(true);
  const [selectedPart, setSelectedPart] = useState<{ name: string; detail: string } | null>(null);

  const sceneRef = useRef<{
    group: THREE.Group;
    matSteel: THREE.MeshStandardMaterial;
    matBevel: THREE.MeshStandardMaterial;
    matWeld: THREE.MeshStandardMaterial;
  } | null>(null);

  const jointType = String(params.jointType ?? 'single-v');
  const thickness = Number(params.plateThickness ?? 12);
  const angleDeg = Number(params.grooveAngle ?? 60);
  const rootFace = Number(params.rootFace ?? 2);
  const rootGap = Number(params.rootGap ?? 2);
  const crown = Number(params.crownHeight ?? 1.5);
  const topWidth = Number(calc.values.topOpeningMm ?? 13.5);
  const areaMm2 = Number(calc.values.grooveAreaMm2 ?? 95);
  const fillerMassG = Number(calc.values.fillerMassG ?? 112);

  const rebuildPlates = () => {
    const s = sceneRef.current;
    if (!s) return;

    while (s.group.children.length > 0) {
      const child = s.group.children.pop()!;
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    }

    // Scale 10 mm -> 0.45 scene units for comfortable viewport framing
    const scale = 0.045;
    const t = thickness * scale;
    const f = Math.min(thickness * 0.6, rootFace) * scale;
    const g = rootGap * scale;
    const plateW = 1.15;
    const len = 1.8;
    const halfAngleRad = ((angleDeg / 2) * Math.PI) / 180;
    const bevelRun = Math.max(0, t - f) * Math.tan(halfAngleRad);

    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: len,
      bevelEnabled: false,
    };

    if (jointType === 'fillet-t') {
      // Horizontal base plate + vertical stem plate
      const baseGeo = new THREE.BoxGeometry(2.4, t, len);
      const baseMesh = new THREE.Mesh(baseGeo, s.matSteel);
      baseMesh.position.y = t / 2;
      baseMesh.userData = {
        partName: 'Base Carbon Steel Plate',
        partDetail: `Thickness ${thickness} mm; ground clean 25 mm adjacent to T-intersection.`,
      };

      const stemGeo = new THREE.BoxGeometry(t, 1.0, len);
      const stemMesh = new THREE.Mesh(stemGeo, s.matSteel);
      stemMesh.position.y = t + 0.5 + g * 0.5;
      stemMesh.userData = {
        partName: 'Vertical Web Plate (T-Joint)',
        partDetail: `Root gap ${rootGap} mm set before tack welding both ends.`,
      };
      s.group.add(baseMesh, stemMesh);

      if (showBead) {
        const leg = t * 0.75;
        const beadShape = new THREE.Shape();
        beadShape.moveTo(0, 0);
        beadShape.lineTo(leg, 0);
        beadShape.lineTo(0, leg);
        beadShape.closePath();
        const beadGeo = new THREE.ExtrudeGeometry(beadShape, extrudeOpts);
        beadGeo.translate(t / 2, t, -len / 2);
        const beadMesh = new THREE.Mesh(beadGeo, s.matWeld);
        beadMesh.userData = {
          partName: 'Fillet Weld Bead',
          partDetail: `Concave/flat fillet leg ${(thickness * 0.75).toFixed(1)} mm.`,
        };
        s.group.add(beadMesh);
      }
      return;
    }

    // Build left and right beveled plates
    const buildPlateShape = (side: -1 | 1): THREE.Shape => {
      const sh = new THREE.Shape();
      const xRoot = (g / 2) * side;
      const xOuter = (g / 2 + plateW) * side;

      if (jointType === 'square-butt') {
        sh.moveTo(xRoot, 0);
        sh.lineTo(xOuter, 0);
        sh.lineTo(xOuter, t);
        sh.lineTo(xRoot, t);
        sh.closePath();
      } else if (jointType === 'double-v') {
        const mid = t / 2;
        const halfBevel = Math.max(0, (t - f) / 2) * Math.tan(halfAngleRad);
        sh.moveTo(xRoot + halfBevel * side, 0);
        sh.lineTo(xOuter, 0);
        sh.lineTo(xOuter, t);
        sh.lineTo(xRoot + halfBevel * side, t);
        sh.lineTo(xRoot, mid + f / 2);
        sh.lineTo(xRoot, mid - f / 2);
        sh.closePath();
      } else if (jointType === 'single-bevel' && side === -1) {
        sh.moveTo(xRoot, 0);
        sh.lineTo(xOuter, 0);
        sh.lineTo(xOuter, t);
        sh.lineTo(xRoot, t);
        sh.closePath();
      } else {
        const run = jointType === 'single-bevel' ? Math.max(0, t - f) * Math.tan((angleDeg * Math.PI) / 180) : bevelRun;
        sh.moveTo(xRoot, 0);
        sh.lineTo(xOuter, 0);
        sh.lineTo(xOuter, t);
        sh.lineTo(xRoot + run * side, t);
        sh.lineTo(xRoot, f);
        sh.closePath();
      }
      return sh;
    };

    const leftGeo = new THREE.ExtrudeGeometry(buildPlateShape(-1), extrudeOpts);
    leftGeo.translate(0, 0.01, -len / 2);
    const leftMesh = new THREE.Mesh(leftGeo, s.matSteel);
    leftMesh.userData = {
      partName: 'Left Beveled Carbon Steel Plate',
      partDetail: `Plate thickness ${thickness} mm, root face ${rootFace} mm, root opening ${rootGap} mm.`,
    };

    const rightGeo = new THREE.ExtrudeGeometry(buildPlateShape(1), extrudeOpts);
    rightGeo.translate(0, 0.01, -len / 2);
    const rightMesh = new THREE.Mesh(rightGeo, s.matSteel);
    rightMesh.userData = {
      partName: 'Right Beveled Carbon Steel Plate',
      partDetail: `Included angle ${angleDeg}° ground cleanly free of mill scale and oxides.`,
    };

    s.group.add(leftMesh, rightMesh);

    if (showBead) {
      const topHalf = (topWidth * scale) / 2;
      const cH = crown * scale;
      const beadShape = new THREE.Shape();
      beadShape.moveTo(-g / 2, 0.01);
      beadShape.lineTo(g / 2, 0.01);
      beadShape.lineTo(topHalf, t + 0.01);
      beadShape.quadraticCurveTo(0, t + cH * 1.4 + 0.01, -topHalf, t + 0.01);
      beadShape.closePath();

      const beadGeo = new THREE.ExtrudeGeometry(beadShape, { depth: len * 0.68, bevelEnabled: false });
      beadGeo.translate(0, 0, -len * 0.34);
      const beadMesh = new THREE.Mesh(beadGeo, s.matWeld);
      beadMesh.userData = {
        partName: 'Deposited Weld Bead & Crown',
        partDetail: `Area ${areaMm2.toFixed(1)} mm² · Crown ${crown.toFixed(1)} mm · Est. ${fillerMassG.toFixed(1)} g steel.`,
      };
      s.group.add(beadMesh);
    }
  };

  useEffect(() => {
    rebuildPlates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jointType, thickness, angleDeg, rootFace, rootGap, crown, showBead, topWidth]);

  const handleInit = (ctx: ThreeSceneContext) => {
    const group = new THREE.Group();
    ctx.subjectGroup.add(group);
    const matSteel = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.42,
      metalness: 0.82,
      side: THREE.DoubleSide,
    });
    const matBevel = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.9,
    });
    const matWeld = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.35,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });

    sceneRef.current = { group, matSteel, matBevel, matWeld };
    rebuildPlates();
    ctx.setHoverTarget([group]);
  };

  return (
    <div className="flex flex-col gap-3">
      <ThreeViewport
        title={`3D Edge Preparation: ${jointType.toUpperCase()} (${thickness} mm Plate)`}
        heightClass="h-[360px]"
        presets={[
          { id: 'iso', label: 'Isometric', position: [2.4, 1.9, 2.8], target: [0, 0.25, 0] },
          { id: 'end', label: 'End Section', position: [0, 0.55, 3.2], target: [0, 0.25, 0] },
          { id: 'top', label: 'Top', position: [0, 3.6, 0.01], target: [0, 0, 0] },
        ]}
        onInitScene={handleInit}
        onSelectPart={setSelectedPart}
        selectedPart={selectedPart}
        dockContent={
          <button
            type="button"
            onClick={() => setShowBead((b) => !b)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              showBead ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {showBead ? 'Hide Weld Bead' : 'Preview Weld Bead'}
          </button>
        }
      />

      {/* Precision 2D Dimensioned Blueprint Cross-Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-slate-600 flex flex-wrap gap-4 font-mono tabular-nums">
          <span>Top Opening (W_top): <strong className="text-slate-900">{topWidth.toFixed(2)} mm</strong></span>
          <span>Groove Area (A_total): <strong className="text-teal-700">{areaMm2.toFixed(1)} mm²</strong></span>
          <span>Filler Steel: <strong className="text-slate-900">{fillerMassG.toFixed(1)} g</strong></span>
          <span>Passes: <strong className="text-slate-900">{calc.values.estimatedPasses}</strong></span>
        </div>
      </div>
    </div>
  );
};
