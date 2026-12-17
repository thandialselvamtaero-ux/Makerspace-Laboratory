import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CalculationOutput, SimParams } from '../../types/lab';
import { ThreeSceneContext, ThreeViewport } from './ThreeViewport';

interface Props {
  params: SimParams;
  calc: CalculationOutput;
}

export const SimAppliances: React.FC<Props> = ({ params, calc }) => {
  const [selectedPart, setSelectedPart] = useState<{ name: string; detail: string } | null>(null);
  const [wireframe, setWireframe] = useState(false);

  const stateRef = useRef({
    appliance: String(params.applianceType ?? 'mixer-grinder'),
    explode: Number(params.explodeFactor ?? 35) / 100,
    rpm: Number(calc.values.shaftRpm ?? 1400),
    wireframe: false,
  });

  stateRef.current = {
    appliance: String(params.applianceType ?? 'mixer-grinder'),
    explode: Number(params.explodeFactor ?? 35) / 100,
    rpm: Number(calc.values.shaftRpm ?? 1400),
    wireframe,
  };

  const partsRef = useRef<{
    rearCap: THREE.Group;
    statorGroup: THREE.Group;
    rotorGroup: THREE.Group;
    frontCap: THREE.Group;
    impellerGroup: THREE.Group;
    capacitorGroup: THREE.Group;
    materials: THREE.MeshStandardMaterial[];
  } | null>(null);

  const currentExplodeRef = useRef(stateRef.current.explode);

  useEffect(() => {
    if (!partsRef.current) return;
    partsRef.current.materials.forEach((mat) => {
      mat.wireframe = wireframe;
    });
  }, [wireframe]);

  const handleInit = (ctx: ThreeSceneContext) => {
    const materials: THREE.MeshStandardMaterial[] = [];

    const matHousing = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.65,
    });
    const matLamination = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.85,
    });
    const matCopper = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.9,
    });
    const matSteelShaft = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.95,
    });
    const matTealAccent = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.4,
      metalness: 0.2,
    });
    const matCap = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.55,
      metalness: 0.1,
    });
    materials.push(matHousing, matLamination, matCopper, matSteelShaft, matTealAccent, matCap);

    const assemblyRoot = new THREE.Group();
    assemblyRoot.position.y = 0.72;
    ctx.subjectGroup.add(assemblyRoot);

    // 1. Rear End-Bell & Bearing Seat
    const rearCap = new THREE.Group();
    rearCap.userData = {
      partName: 'Rear End-Bell & Ball Bearing (6202)',
      partDetail: 'Supports rotor tail shaft concentrically, maintains stator air-gap (~0.35 mm), and houses rear cooling intake.',
    };
    const rearDome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.22, 32),
      matHousing
    );
    rearDome.rotation.z = Math.PI / 2;
    rearDome.castShadow = !ctx.isSoftwareGl;
    const rearBearing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.04, 12, 24),
      matSteelShaft
    );
    rearBearing.rotation.y = Math.PI / 2;
    rearBearing.position.x = 0.12;
    rearCap.add(rearDome, rearBearing);
    assemblyRoot.add(rearCap);

    // 2. Laminated Stator Core + Copper Field Coils
    const statorGroup = new THREE.Group();
    statorGroup.userData = {
      partName: 'Laminated Silicon-Steel Stator & Copper Windings',
      partDetail: 'Stacked 0.5 mm insulated laminations suppress eddy currents while enameled copper coils produce the magnetic flux field.',
    };
    const statorOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.50, 0.50, 0.62, 32, 1, true),
      matLamination
    );
    statorOuter.rotation.z = Math.PI / 2;
    statorOuter.castShadow = !ctx.isSoftwareGl;
    const statorFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.53, 0.53, 0.08, 32),
      matHousing
    );
    statorFlange.rotation.z = Math.PI / 2;
    statorGroup.add(statorOuter, statorFlange);

    // 6 Copper Stator Winding Poles
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.12, 0.045, 10, 18),
        matCopper
      );
      coil.position.set(0, Math.cos(ang) * 0.34, Math.sin(ang) * 0.34);
      coil.rotation.y = Math.PI / 2;
      coil.rotation.x = ang;
      statorGroup.add(coil);
    }
    assemblyRoot.add(statorGroup);

    // 3. Rotating Rotor / Commutator Armature & Shaft
    const rotorGroup = new THREE.Group();
    rotorGroup.userData = {
      partName: 'Rotor / Slotted Armature & Commutator',
      partDetail: 'Rotates inside the stator bore. Universal motors use segmented copper commutator bars + carbon brushes; induction fans use squirrel-cage aluminum bars.',
    };
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.85, 20),
      matSteelShaft
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.castShadow = !ctx.isSoftwareGl;
    const rotorStack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.54, 24),
      matLamination
    );
    rotorStack.rotation.z = Math.PI / 2;
    const commutator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18),
      matCopper
    );
    commutator.rotation.z = Math.PI / 2;
    commutator.position.x = -0.38;
    const coolingFan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16),
      matTealAccent
    );
    coolingFan.rotation.z = Math.PI / 2;
    coolingFan.position.x = 0.34;
    rotorGroup.add(shaft, rotorStack, commutator, coolingFan);
    assemblyRoot.add(rotorGroup);

    // 4. Front Mounting Housing & Drive Bearing
    const frontCap = new THREE.Group();
    frontCap.userData = {
      partName: 'Front Drive Housing & Thermal Cutout Mount',
      partDetail: 'Aligns drive-end bearing, encloses cooling airflow shroud, and mounts overload safety switch.',
    };
    const frontBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.38, 0.22, 32),
      matHousing
    );
    frontBody.rotation.z = Math.PI / 2;
    const frontBearing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.038, 12, 24),
      matSteelShaft
    );
    frontBearing.rotation.y = Math.PI / 2;
    frontBearing.position.x = -0.10;
    frontCap.add(frontBody, frontBearing);
    assemblyRoot.add(frontCap);

    // 5. Driven Load Stage (Blade / Coupler / Drum Pulley)
    const impellerGroup = new THREE.Group();
    impellerGroup.userData = {
      partName: 'Output Load Coupling / Fan Impeller',
      partDetail: 'Transfers mechanical shaft torque to mixer blades, fan airfoils, grinding wheel, or washing drum pulley.',
    };
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.14, 20),
      matTealAccent
    );
    hub.rotation.z = Math.PI / 2;
    impellerGroup.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.48, 0.11),
        matTealAccent
      );
      blade.rotation.x = (b * Math.PI) / 2;
      blade.position.set(0.04, Math.cos(blade.rotation.x) * 0.24, Math.sin(blade.rotation.x) * 0.24);
      impellerGroup.add(blade);
    }
    assemblyRoot.add(impellerGroup);

    // 6. Start/Run Capacitor Module
    const capacitorGroup = new THREE.Group();
    capacitorGroup.userData = {
      partName: 'Polypropylene Run Capacitor (2.25–4 µF) / Brush Holder',
      partDetail: 'Creates 90° phase shift in induction fan windings for starting torque, or houses spring-loaded carbon brushes in universal motors.',
    };
    const capCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 20),
      matCap
    );
    capCan.castShadow = !ctx.isSoftwareGl;
    const capBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.114, 0.06, 20),
      matTealAccent
    );
    capBand.position.y = 0.08;
    capacitorGroup.add(capCan, capBand);
    capacitorGroup.position.set(0, 0.72, 0.35);
    assemblyRoot.add(capacitorGroup);

    // Support Pedestal Stand
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.18, 0.65),
      matHousing
    );
    pedestal.position.y = -0.62;
    pedestal.receiveShadow = true;
    assemblyRoot.add(pedestal);

    partsRef.current = {
      rearCap,
      statorGroup,
      rotorGroup,
      frontCap,
      impellerGroup,
      capacitorGroup,
      materials,
    };

    ctx.setHoverTarget([
      rearCap,
      statorGroup,
      rotorGroup,
      frontCap,
      impellerGroup,
      capacitorGroup,
    ]);
  };

  const handleUpdate = (_ctx: ThreeSceneContext, delta: number) => {
    const p = partsRef.current;
    if (!p) return;

    currentExplodeRef.current = THREE.MathUtils.damp(
      currentExplodeRef.current,
      stateRef.current.explode,
      7,
      delta
    );
    const e = currentExplodeRef.current;

    // Smooth axial exploded separation
    p.rearCap.position.x = -0.50 - e * 0.95;
    p.statorGroup.position.x = -0.05 - e * 0.25;
    p.rotorGroup.position.x = 0.05 + e * 0.20;
    p.frontCap.position.x = 0.50 + e * 0.75;
    p.impellerGroup.position.x = 0.85 + e * 1.25;
    p.capacitorGroup.position.y = 0.68 + e * 0.48;

    // Visual shaft rotation scaled cleanly so high RPM remains readable
    const visualOmega = Math.min(18, Math.max(1.5, stateRef.current.rpm / 220));
    p.rotorGroup.rotation.x += visualOmega * delta;
    p.impellerGroup.rotation.x += visualOmega * delta;
  };

  return (
    <div className="flex flex-col gap-3">
      <ThreeViewport
        title={`3D Exploded Appliance Motor (${String(params.applianceType ?? 'mixer-grinder').replace('-', ' ')})`}
        onInitScene={handleInit}
        onUpdateScene={handleUpdate}
        onSelectPart={setSelectedPart}
        selectedPart={selectedPart}
        dockContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                wireframe ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {wireframe ? 'Shaded View' : 'Wireframe'}
            </button>
            <span className="text-xs font-mono text-slate-600 px-1 whitespace-nowrap tabular-nums">
              {Number(calc.values.shaftRpm ?? 0).toFixed(0)} RPM · {Number(calc.values.efficiencyPct ?? 0).toFixed(1)}% η
            </span>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          Click any 3D sub-assembly (Rear End-Bell, Stator Core, Rotor, Front Cap, Impeller, or Capacitor) to inspect its mechanical & electrical role.
        </span>
        <span className="font-mono tabular-nums text-slate-800">
          I = {Number(calc.values.currentDrawA ?? 0).toFixed(2)} A · P_in = {Number(calc.values.inputPowerW ?? 0).toFixed(1)} W · Copper Loss = {Number(calc.values.copperLossW ?? 0).toFixed(1)} W
        </span>
      </div>
    </div>
  );
};
