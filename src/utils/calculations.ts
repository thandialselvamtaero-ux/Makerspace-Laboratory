import {
  CalculationOutput,
  ExperimentId,
  SimParams,
} from '../types/lab';

function num(v: number | string | undefined, fallback = 0): number {
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  if (typeof v === 'string') {
    const parsed = parseFloat(v);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function round(val: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

export function calculateExperiment(
  id: ExperimentId,
  params: SimParams
): CalculationOutput {
  switch (id) {
    case 'tools-handling': {
      const mode = String(params.toolMode ?? 'torque-wrench');
      const force = num(params.appliedForce, 120);
      const arm = num(params.leverArm, 0.30);
      const angleDeg = num(params.gripAngle, 90);
      const boltDia = num(params.boltDiameter, 12);
      const measuredDim = num(params.specimenDim, 24.64);
      const zeroError = num(params.zeroError, 0.04);

      const angleRad = (angleDeg * Math.PI) / 180;
      const torque = force * arm * Math.sin(angleRad);
      const nutFactor = 0.2;
      const clampingForce = (torque * 1000) / (nutFactor * boltDia); // N
      const correctedDim = measuredDim - zeroError;
      const msr = Math.floor(measuredDim);
      const vsr = Math.round(((measuredDim - msr) / 0.02));
      const efficiencyPct = Math.sin(angleRad) * 100;

      // Grade M8.8 steel bolt proof torque check (approx 0.2 * d * F_proof)
      const proofStress = 580; // MPa
      const areaStress = (Math.PI / 4) * Math.pow(boltDia * 0.85, 2);
      const maxSafeClamp = proofStress * areaStress * 0.75;
      let statusLabel = 'Nominal Handling';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (angleDeg < 60) {
        statusLabel = 'Off-Axis Slip Risk';
        statusTone = 'warning';
      }
      if (clampingForce > maxSafeClamp && mode === 'torque-wrench') {
        statusLabel = 'Over-Torque Yield Risk';
        statusTone = 'critical';
      }

      return {
        values: {
          toolMode: mode,
          appliedForce: round(force, 1),
          leverArm: round(arm, 3),
          gripAngle: round(angleDeg, 0),
          boltDiameter: round(boltDia, 0),
          specimenDim: round(measuredDim, 2),
          zeroError: round(zeroError, 2),
          torqueNm: round(torque, 2),
          clampingForceN: round(clampingForce, 0),
          correctedDimMm: round(correctedDim, 2),
          vernierDivisions: vsr,
          gripEfficiencyPct: round(efficiencyPct, 1),
        },
        steps: [
          {
            label: 'Applied Torque',
            equation: 'τ = F × L × sin(θ)',
            substitution: `${force.toFixed(1)} N × ${arm.toFixed(3)} m × sin(${angleDeg}°)`,
            result: torque.toFixed(2),
            unit: 'N·m',
          },
          {
            label: 'Fastener Clamping Force (K = 0.20)',
            equation: 'Fc = τ / (K × d)',
            substitution: `${torque.toFixed(2)} N·m / (0.20 × ${(boltDia / 1000).toFixed(3)} m)`,
            result: clampingForce.toFixed(0),
            unit: 'N',
          },
          {
            label: 'Corrected Vernier Measurement',
            equation: 'Lc = MSR + (VSR × 0.02) − e₀',
            substitution: `${msr} + (${vsr} × 0.02) − (${zeroError.toFixed(2)})`,
            result: correctedDim.toFixed(2),
            unit: 'mm',
          },
          {
            label: 'Force Transmission Efficiency',
            equation: 'η_grip = sin(θ) × 100%',
            substitution: `sin(${angleDeg}°) × 100%`,
            result: efficiencyPct.toFixed(1),
            unit: '%',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote:
          mode === 'vernier-caliper'
            ? `MSR ${msr} mm + ${vsr} vernier divisions gives ${measuredDim.toFixed(2)} mm; corrected for ${zeroError.toFixed(2)} mm zero error = ${correctedDim.toFixed(2)} mm.`
            : `Perpendicular pull (90°) maximizes torque (${torque.toFixed(2)} N·m) and minimizes wrench jaw cam-out.`,
      };
    }

    case 'home-appliances': {
      const appliance = String(params.applianceType ?? 'mixer-grinder');
      const voltage = num(params.supplyVoltage, 230);
      const loadPct = num(params.mechanicalLoad, 60);
      const windingRes = num(params.windingResistance, 12);
      const capHealthPct = num(params.capacitorHealth, 95);

      const ratedPowerMap: Record<string, number> = {
        'mixer-grinder': 750,
        'ceiling-fan': 75,
        'table-fan': 55,
        'bench-grinder': 375,
        'washing-machine': 450,
      };
      const noLoadRpmMap: Record<string, number> = {
        'mixer-grinder': 18000,
        'ceiling-fan': 380,
        'table-fan': 1380,
        'bench-grinder': 2850,
        'washing-machine': 1420,
      };
      const ratedP = ratedPowerMap[appliance] ?? 450;
      const baseRpm = noLoadRpmMap[appliance] ?? 1400;

      const vRatio = voltage / 230;
      const pfBase = appliance === 'mixer-grinder' ? 0.92 : 0.78 * (capHealthPct / 100);
      const pf = Math.max(0.45, Math.min(0.98, pfBase));

      const shaftRpm =
        appliance === 'mixer-grinder'
          ? baseRpm * vRatio * (1 - 0.35 * (loadPct / 100))
          : baseRpm * (1 - 0.08 * (loadPct / 100) / Math.max(0.4, vRatio));

      const pOut = ratedP * (loadPct / 100) * Math.pow(vRatio, 1.15);
      const current =
        (pOut / Math.max(0.45, voltage * pf * 0.78)) +
        (ratedP * 0.14) / Math.max(100, voltage);
      const pIn = voltage * current * pf;
      const copperLoss = Math.pow(current, 2) * windingRes * 0.25;
      const efficiency = pIn > 0 ? Math.min(92, (pOut / pIn) * 100) : 0;
      const torqueNm = shaftRpm > 0 ? (pOut * 60) / (2 * Math.PI * shaftRpm) : 0;

      let statusLabel = 'Normal Operation';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (capHealthPct < 65 && appliance !== 'mixer-grinder') {
        statusLabel = 'Weak Start Capacitor';
        statusTone = 'warning';
      }
      if (windingRes > 28 || current > (ratedP / 120)) {
        statusLabel = 'Overcurrent / Winding Fault';
        statusTone = 'critical';
      }

      return {
        values: {
          applianceType: appliance,
          supplyVoltage: round(voltage, 0),
          mechanicalLoad: round(loadPct, 0),
          windingResistance: round(windingRes, 1),
          capacitorHealth: round(capHealthPct, 0),
          currentDrawA: round(current, 2),
          powerFactor: round(pf, 2),
          inputPowerW: round(pIn, 1),
          outputPowerW: round(pOut, 1),
          shaftRpm: round(shaftRpm, 0),
          torqueNm: round(torqueNm, 2),
          copperLossW: round(copperLoss, 1),
          efficiencyPct: round(efficiency, 1),
        },
        steps: [
          {
            label: 'Electrical Input Power',
            equation: 'P_in = V × I × cos(φ)',
            substitution: `${voltage} V × ${current.toFixed(2)} A × ${pf.toFixed(2)}`,
            result: pIn.toFixed(1),
            unit: 'W',
          },
          {
            label: 'Shaft Angular Speed & Torque',
            equation: 'τ = (P_out × 60) / (2π × N)',
            substitution: `(${pOut.toFixed(1)} × 60) / (2π × ${shaftRpm.toFixed(0)} RPM)`,
            result: torqueNm.toFixed(2),
            unit: 'N·m',
          },
          {
            label: 'Stator/Armature Copper Loss',
            equation: 'P_cu = I² × R_eff',
            substitution: `${current.toFixed(2)}² A² × ${(windingRes * 0.25).toFixed(2)} Ω`,
            result: copperLoss.toFixed(1),
            unit: 'W',
          },
          {
            label: 'Electromechanical Efficiency',
            equation: 'η = (P_out / P_in) × 100%',
            substitution: `(${pOut.toFixed(1)} / ${pIn.toFixed(1)}) × 100%`,
            result: efficiency.toFixed(1),
            unit: '%',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${appliance.replace('-', ' ')} running at ${shaftRpm.toFixed(0)} RPM with ${efficiency.toFixed(1)}% electromechanical efficiency.`,
      };
    }

    case 'bicycle-assembly': {
      const chainring = num(params.chainringTeeth, 44);
      const cassette = num(params.cassetteTeeth, 16);
      const cadence = num(params.cadenceRpm, 75);
      const wheelDiaMm = num(params.wheelDiameterMm, 660);
      const crankMm = num(params.crankLengthMm, 170);
      const pedalForce = num(params.pedalForceN, 180);

      const wheelDiaM = wheelDiaMm / 1000;
      const wheelRadiusM = wheelDiaM / 2;
      const crankM = crankMm / 1000;

      const gearRatio = chainring / cassette;
      const wheelRpm = cadence * gearRatio;
      const developmentM = Math.PI * wheelDiaM * gearRatio;
      const speedMs = (cadence / 60) * developmentM;
      const speedKmh = speedMs * 3.6;
      const pedalTorque = pedalForce * crankM;
      const wheelTorque = pedalTorque / gearRatio;
      const tractiveForce = wheelTorque / wheelRadiusM;
      const mechAdvantage = (cassette / chainring) * (crankM / wheelRadiusM);
      const powerW = pedalTorque * ((2 * Math.PI * cadence) / 60);

      let statusLabel = 'Optimal Cadence Band';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (gearRatio > 3.6 && cadence < 55) {
        statusLabel = 'High Chain Tension / Low Cadence';
        statusTone = 'warning';
      }

      return {
        values: {
          chainringTeeth: round(chainring, 0),
          cassetteTeeth: round(cassette, 0),
          cadenceRpm: round(cadence, 0),
          wheelDiameterMm: round(wheelDiaMm, 0),
          crankLengthMm: round(crankMm, 0),
          pedalForceN: round(pedalForce, 0),
          gearRatio: round(gearRatio, 2),
          wheelRpm: round(wheelRpm, 1),
          developmentM: round(developmentM, 2),
          speedKmh: round(speedKmh, 1),
          wheelTorqueNm: round(wheelTorque, 2),
          tractiveForceN: round(tractiveForce, 1),
          mechAdvantage: round(mechAdvantage, 3),
          riderPowerW: round(powerW, 1),
        },
        steps: [
          {
            label: 'Transmission Gear Ratio',
            equation: 'GR = N_front / N_rear',
            substitution: `${chainring} T / ${cassette} T`,
            result: gearRatio.toFixed(2),
            unit: ': 1',
          },
          {
            label: 'Roll-Out (Development per Pedal Turn)',
            equation: 'D_dev = π × D_wheel × GR',
            substitution: `π × ${wheelDiaM.toFixed(3)} m × ${gearRatio.toFixed(2)}`,
            result: developmentM.toFixed(2),
            unit: 'm/rev',
          },
          {
            label: 'Road Speed',
            equation: 'v = (N_cadence / 60) × D_dev × 3.6',
            substitution: `(${cadence} / 60) × ${developmentM.toFixed(2)} × 3.6`,
            result: speedKmh.toFixed(1),
            unit: 'km/h',
          },
          {
            label: 'Rear Wheel Torque & Mechanical Advantage',
            equation: 'τ_wheel = (F_pedal × L_crank) / GR',
            substitution: `(${pedalForce} N × ${crankM.toFixed(3)} m) / ${gearRatio.toFixed(2)}`,
            result: wheelTorque.toFixed(2),
            unit: 'N·m',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${chainring}T/${cassette}T yields ${gearRatio.toFixed(2)}:1 ratio, advancing ${developmentM.toFixed(2)} m per crank revolution (${speedKmh.toFixed(1)} km/h).`,
      };
    }

    case 'welding-safety': {
      const process = String(params.weldingProcess ?? 'SMAW');
      const current = num(params.arcCurrent, 120);
      const thickness = num(params.plateThickness, 6);
      const distance = num(params.operatorDistance, 0.6);
      const shadeNo = num(params.helmetShade, 11);
      const ventFlow = num(params.ventilationFlow, 600);

      const processFactor =
        process === 'GTAW' ? 0.75 : process === 'GMAW' ? 1.15 : process === 'OXY' ? 0.25 : 1.0;

      // Recommended ANSI Z49.1 / Z87.1 shade
      const recShade =
        process === 'OXY'
          ? 5
          : current < 60
          ? 8
          : current < 160
          ? 10
          : current < 250
          ? 11
          : 12;

      // Radiated optical power (~12% of arc electrical power ~ 25V * I)
      const arcPowerW = 24 * current * processFactor;
      const radPowerW = arcPowerW * 0.12;
      const irradianceWm2 = radPowerW / (4 * Math.PI * Math.pow(distance, 2));
      // Shade attenuation transmittance T = 10^(-0.428 * (S - 1))
      const transmittance = Math.pow(10, -0.428 * (shadeNo - 1));
      const transmittedWm2 = irradianceWm2 * transmittance;

      // Fume generation rate ~ 0.4 mg/s per 100A for SMAW, scaled by process
      const fumeGenMgMin = (current / 100) * 24 * (process === 'GMAW' ? 0.85 : process === 'GTAW' ? 0.2 : 1.1);
      const effectiveAirM3Min = Math.max(1.5, ventFlow / 60);
      const fumeConcMgM3 = fumeGenMgMin / effectiveAirM3Min;
      const recCurrent = thickness * 35;

      let statusLabel = 'Safe Operating Envelope';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (shadeNo < recShade || fumeConcMgM3 > 5.0) {
        statusLabel =
          shadeNo < recShade && fumeConcMgM3 > 5.0
            ? 'Insufficient Shade & High Fume'
            : shadeNo < recShade
            ? `Increase Lens to Shade ${recShade}+`
            : 'Fume Exceeds 5 mg/m³ TLV';
        statusTone = shadeNo < recShade - 1 || fumeConcMgM3 > 8 ? 'critical' : 'warning';
      }

      return {
        values: {
          weldingProcess: process,
          arcCurrent: round(current, 0),
          plateThickness: round(thickness, 1),
          operatorDistance: round(distance, 2),
          helmetShade: round(shadeNo, 0),
          ventilationFlow: round(ventFlow, 0),
          recommendedShade: recShade,
          recommendedCurrentA: round(recCurrent, 0),
          irradianceWm2: round(irradianceWm2, 1),
          transmittedWm2: round(transmittedWm2 * 1000, 3), // mW/m²
          fumeConcMgM3: round(fumeConcMgM3, 2),
        },
        steps: [
          {
            label: 'Unfiltered Arc Irradiance (Inverse-Square Law)',
            equation: 'E = P_rad / (4π × d²)',
            substitution: `${radPowerW.toFixed(1)} W / (4π × ${distance.toFixed(2)}² m²)`,
            result: irradianceWm2.toFixed(1),
            unit: 'W/m²',
          },
          {
            label: 'Attenuated Eye Exposure Behind Filter',
            equation: 'E_eye = E × 10^(−0.428 × (S − 1))',
            substitution: `${irradianceWm2.toFixed(1)} × 10^(−0.428 × ${shadeNo - 1})`,
            result: (transmittedWm2 * 1000).toFixed(3),
            unit: 'mW/m²',
          },
          {
            label: 'Breathing Zone Fume Concentration',
            equation: 'C_fume = ṁ_fume / (Q_LEV / 60)',
            substitution: `${fumeGenMgMin.toFixed(1)} mg/min / ${effectiveAirM3Min.toFixed(2)} m³/min`,
            result: fumeConcMgM3.toFixed(2),
            unit: 'mg/m³',
          },
          {
            label: 'Nominal Current Guideline for Plate Thickness',
            equation: 'I_nom ≈ 35 A/mm × t',
            substitution: `35 × ${thickness.toFixed(1)} mm`,
            result: recCurrent.toFixed(0),
            unit: 'A',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `ANSI Z87.1 recommends Shade ${recShade}+ at ${current} A. Fume level is ${fumeConcMgM3.toFixed(2)} mg/m³ (OSHA/ACGIH guideline ≤ 5.0 mg/m³).`,
      };
    }

    case 'gmaw-power-source': {
      const voc = num(params.openCircuitVoltage, 28);
      const wfs = num(params.wireFeedSpeed, 7.5); // m/min
      const wireDia = num(params.wireDiameter, 1.0); // mm
      const gas = String(params.shieldingGas ?? '75Ar-25CO2');
      const ctwd = num(params.ctwdMm, 15);
      const travelSpeed = num(params.travelSpeed, 300); // mm/min

      // Wire cross section
      const areaMm2 = (Math.PI / 4) * Math.pow(wireDia, 2);
      // Empirical CV relationship: current scales with wire feed speed & wire area, tempered by CTWD I^2R preheat
      const ctwdFactor = 1 - (ctwd - 15) * 0.008;
      const arcCurrent = Math.max(40, wfs * areaMm2 * 31.5 * ctwdFactor);
      // CV droop slope ~ 0.025 V/A
      const droopSlope = 0.025;
      const arcVoltage = Math.max(13, voc - droopSlope * arcCurrent);
      const arcPowerKw = (arcVoltage * arcCurrent) / 1000;
      const thermalEff = 0.80;
      const heatInputKjMm = (thermalEff * arcVoltage * arcCurrent * 60) / (1000 * travelSpeed);

      // Deposition rate (kg/h): steel density 7.85 g/cm3 = 0.00785 g/mm3
      const depEff = gas === '100CO2' ? 0.92 : 0.96;
      const depRateKgH = (areaMm2 * (wfs * 1000) * 60 * 0.00785 * depEff) / 1000;

      // Determine metal transfer mode
      let transferMode = 'Globular';
      if (arcVoltage < 20.5 && arcCurrent < 175) {
        transferMode = 'Short-Circuiting';
      } else if (
        arcVoltage >= 24.5 &&
        arcCurrent >= 210 &&
        gas !== '100CO2'
      ) {
        transferMode = 'Axial Spray';
      }

      let statusLabel = `${transferMode} Transfer`;
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (transferMode === 'Globular') {
        statusLabel = 'Globular (Higher Spatter)';
        statusTone = 'warning';
      }
      if (arcVoltage < 15 || arcCurrent > 360) {
        statusLabel = 'Unstable Arc / Stubbing';
        statusTone = 'critical';
      }

      return {
        values: {
          openCircuitVoltage: round(voc, 1),
          wireFeedSpeed: round(wfs, 1),
          wireDiameter: round(wireDia, 1),
          shieldingGas: gas,
          ctwdMm: round(ctwd, 0),
          travelSpeed: round(travelSpeed, 0),
          arcCurrentA: round(arcCurrent, 1),
          arcVoltageV: round(arcVoltage, 1),
          arcPowerKw: round(arcPowerKw, 2),
          heatInputKjMm: round(heatInputKjMm, 2),
          depositionRateKgH: round(depRateKgH, 2),
          transferMode,
        },
        steps: [
          {
            label: 'CV Power Source Arc Voltage (Self-Regulating Droop)',
            equation: 'V_arc = V_oc − m × I_arc',
            substitution: `${voc.toFixed(1)} V − (0.025 V/A × ${arcCurrent.toFixed(1)} A)`,
            result: arcVoltage.toFixed(1),
            unit: 'V',
          },
          {
            label: 'Arc Electrical Power',
            equation: 'P_arc = (V_arc × I_arc) / 1000',
            substitution: `(${arcVoltage.toFixed(1)} V × ${arcCurrent.toFixed(1)} A) / 1000`,
            result: arcPowerKw.toFixed(2),
            unit: 'kW',
          },
          {
            label: 'Net Welding Heat Input (η = 0.80)',
            equation: 'HI = (η × V_arc × I_arc × 60) / (1000 × S)',
            substitution: `(0.80 × ${arcVoltage.toFixed(1)} × ${arcCurrent.toFixed(1)} × 60) / (1000 × ${travelSpeed})`,
            result: heatInputKjMm.toFixed(2),
            unit: 'kJ/mm',
          },
          {
            label: 'Wire Deposition Rate',
            equation: 'ṁ = (π/4)d² × v_w × 60 × ρ × η_dep',
            substitution: `${areaMm2.toFixed(3)} mm² × ${wfs} m/min × 7.85 g/cm³ × ${depEff}`,
            result: depRateKgH.toFixed(2),
            unit: 'kg/h',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `Operating at ${arcVoltage.toFixed(1)} V / ${arcCurrent.toFixed(1)} A in ${transferMode} transfer mode (${gas}).`,
      };
    }

    case 'joint-groove-prep': {
      const jointType = String(params.jointType ?? 'single-v');
      const t = num(params.plateThickness, 12);
      const angleDeg = num(params.grooveAngle, 60);
      const rootFace = num(params.rootFace, 2);
      const rootGap = num(params.rootGap, 2);
      const length = num(params.weldLength, 150);
      const crown = num(params.crownHeight, 1.5);

      const halfAngleRad = ((angleDeg / 2) * Math.PI) / 180;
      const bevelH = Math.max(0, t - rootFace);
      let topWidth = rootGap;
      let grooveArea = rootGap * t;

      if (jointType === 'square-butt') {
        topWidth = rootGap;
        grooveArea = rootGap * t;
      } else if (jointType === 'single-v') {
        const halfSpread = bevelH * Math.tan(halfAngleRad);
        topWidth = rootGap + 2 * halfSpread;
        grooveArea = rootGap * t + Math.pow(bevelH, 2) * Math.tan(halfAngleRad);
      } else if (jointType === 'double-v') {
        const halfH = Math.max(0, (t - rootFace) / 2);
        topWidth = rootGap + 2 * halfH * Math.tan(halfAngleRad);
        grooveArea = rootGap * t + 2 * Math.pow(halfH, 2) * Math.tan(halfAngleRad);
      } else if (jointType === 'single-bevel') {
        const spread = bevelH * Math.tan((angleDeg * Math.PI) / 180);
        topWidth = rootGap + spread;
        grooveArea = rootGap * t + 0.5 * Math.pow(bevelH, 2) * Math.tan((angleDeg * Math.PI) / 180);
      } else {
        // fillet T-joint leg = t * 0.75
        const leg = t * 0.75;
        topWidth = leg;
        grooveArea = 0.5 * leg * leg;
      }

      const crownArea = (2 / 3) * topWidth * crown;
      const totalCrossArea = grooveArea + crownArea; // mm2
      const volumeCm3 = (totalCrossArea * length) / 1000;
      const steelDensity = 7.85; // g/cm3
      const fillerMassG = volumeCm3 * steelDensity;
      const passArea = 18; // typical 18 mm2 per pass
      const passes = Math.max(1, Math.ceil(totalCrossArea / passArea));

      let statusLabel = 'Standard Edge Preparation';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (t > 10 && jointType === 'square-butt') {
        statusLabel = 'Thick Plate Needs Bevel';
        statusTone = 'warning';
      }
      if (rootGap > 4.5) {
        statusLabel = 'Excessive Root Gap (Burn-Through)';
        statusTone = 'critical';
      }

      return {
        values: {
          jointType,
          plateThickness: round(t, 1),
          grooveAngle: round(angleDeg, 0),
          rootFace: round(rootFace, 1),
          rootGap: round(rootGap, 1),
          weldLength: round(length, 0),
          crownHeight: round(crown, 1),
          topOpeningMm: round(topWidth, 2),
          grooveAreaMm2: round(totalCrossArea, 2),
          weldVolumeCm3: round(volumeCm3, 2),
          fillerMassG: round(fillerMassG, 1),
          estimatedPasses: passes,
        },
        steps: [
          {
            label: 'Top Groove Opening Width',
            equation: 'W_top = g + 2(t − f) tan(θ / 2)',
            substitution: `Joint ${jointType}: t=${t}mm, f=${rootFace}mm, g=${rootGap}mm`,
            result: topWidth.toFixed(2),
            unit: 'mm',
          },
          {
            label: 'Total Weld Cross-Sectional Area',
            equation: 'A_total = A_groove + (2/3) W_top × h_r',
            substitution: `${grooveArea.toFixed(2)} + ${(crownArea).toFixed(2)}`,
            result: totalCrossArea.toFixed(2),
            unit: 'mm²',
          },
          {
            label: 'Deposited Weld Metal Volume',
            equation: 'V_w = (A_total × L) / 1000',
            substitution: `(${totalCrossArea.toFixed(2)} mm² × ${length} mm) / 1000`,
            result: volumeCm3.toFixed(2),
            unit: 'cm³',
          },
          {
            label: 'Carbon Steel Filler Mass (ρ = 7.85 g/cm³)',
            equation: 'm_filler = ρ × V_w',
            substitution: `7.85 g/cm³ × ${volumeCm3.toFixed(2)} cm³`,
            result: fillerMassG.toFixed(1),
            unit: 'g',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${jointType} joint requires ${totalCrossArea.toFixed(1)} mm² cross-section (${fillerMassG.toFixed(1)} g steel over ${length} mm, ~${passes} pass${passes > 1 ? 'es' : ''}).`,
      };
    }

    case 'mmaw-carbon-steel': {
      const specimen = String(params.workpieceType ?? 'plate');
      const electrode = String(params.electrodeClass ?? 'E7018');
      const eDia = num(params.electrodeDiameter, 3.15);
      const current = num(params.weldingCurrent, 115);
      const arcLength = num(params.arcLengthMm, 3.0);
      const travelSpeed = num(params.travelSpeed, 150);
      const angleDeg = num(params.electrodeAngle, 75);

      const arcVoltage = 20 + 0.04 * current + 1.6 * (arcLength - 2.5);
      const eta = 0.75; // SMAW thermal efficiency
      const heatInput = (eta * arcVoltage * current * 60) / (1000 * travelSpeed);
      const penetrationMm = Math.min(8.5, (0.018 * Math.pow(current, 1.18)) / Math.pow(travelSpeed / 100, 0.42) * (electrode === 'E6013' ? 0.9 : 1.05));
      const beadWidthMm = Math.min(18, 3.2 + (current / 32) + (arcLength * 0.85) - (travelSpeed / 120));
      const hazWidthMm = 1.6 * Math.sqrt(heatInput * 10);
      const burnOffMmMin = 120 + 1.15 * current * (3.15 / eDia);

      // Ideal current window per electrode diameter
      const minA = eDia === 2.5 ? 60 : eDia === 3.15 ? 90 : 130;
      const maxA = eDia === 2.5 ? 95 : eDia === 3.15 ? 135 : 190;

      let statusLabel = 'Sound Weld Bead';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (arcLength > 4.5) {
        statusLabel = 'Long Arc — Porosity / Spatter Risk';
        statusTone = 'warning';
      } else if (current < minA) {
        statusLabel = 'Low Current — Lack of Fusion';
        statusTone = 'warning';
      } else if (current > maxA) {
        statusLabel = 'Excess Current — Undercut / Burn-Through';
        statusTone = 'critical';
      }

      return {
        values: {
          workpieceType: specimen,
          electrodeClass: electrode,
          electrodeDiameter: round(eDia, 2),
          weldingCurrent: round(current, 0),
          arcLengthMm: round(arcLength, 1),
          travelSpeed: round(travelSpeed, 0),
          electrodeAngle: round(angleDeg, 0),
          arcVoltageV: round(arcVoltage, 1),
          heatInputKjMm: round(heatInput, 2),
          penetrationMm: round(penetrationMm, 2),
          beadWidthMm: round(beadWidthMm, 1),
          hazWidthMm: round(hazWidthMm, 2),
          burnOffMmMin: round(burnOffMmMin, 0),
        },
        steps: [
          {
            label: 'SMAW Arc Voltage Characteristic',
            equation: 'V_arc = 20 + 0.04·I + 1.6·(L_arc − 2.5)',
            substitution: `20 + 0.04(${current}) + 1.6(${arcLength.toFixed(1)} − 2.5)`,
            result: arcVoltage.toFixed(1),
            unit: 'V',
          },
          {
            label: 'Heat Input (η = 0.75)',
            equation: 'HI = (0.75 × V_arc × I × 60) / (1000 × v)',
            substitution: `(0.75 × ${arcVoltage.toFixed(1)} × ${current} × 60) / (1000 × ${travelSpeed})`,
            result: heatInput.toFixed(2),
            unit: 'kJ/mm',
          },
          {
            label: 'Estimated Weld Penetration',
            equation: 'p = C_e × I¹·¹⁸ / (v / 100)⁰·⁴²',
            substitution: `Model (${electrode}) at ${current} A, ${travelSpeed} mm/min`,
            result: penetrationMm.toFixed(2),
            unit: 'mm',
          },
          {
            label: 'Electrode Burn-Off Rate',
            equation: 'R_b = 120 + 1.15·I·(3.15 / d_e)',
            substitution: `120 + 1.15(${current})(3.15 / ${eDia})`,
            result: burnOffMmMin.toFixed(0),
            unit: 'mm/min',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${electrode} (${eDia} mm) on ${specimen}: ${penetrationMm.toFixed(2)} mm penetration, ${beadWidthMm.toFixed(1)} mm bead width, HAZ ${hazWidthMm.toFixed(2)} mm.`,
      };
    }

    case 'solid-modelling': {
      const template = String(params.partTemplate ?? 'flanged-housing');
      const outerD = num(params.outerDiameter, 80); // mm
      const boreD = Math.min(outerD - 10, num(params.boreDiameter, 28)); // mm
      const height = num(params.extrudeHeight, 36); // mm
      const filletR = num(params.filletRadius, 3); // mm
      const boltCount = num(params.boltHoles, 4);
      const material = String(params.cadMaterial ?? 'aluminum-6061');

      const densityMap: Record<string, number> = {
        'aluminum-6061': 2.70,
        'steel-1045': 7.85,
        'abs-polymer': 1.05,
        'brass-c360': 8.50,
      };
      const rho = densityMap[material] ?? 2.70;

      const rOut = outerD / 2;
      const rIn = boreD / 2;
      const holeDia = Math.max(4, Math.min(10, (outerD - boreD) * 0.22));
      const holeArea = boltCount * Math.PI * Math.pow(holeDia / 2, 2);

      let grossAreaMm2 = Math.PI * (rOut * rOut - rIn * rIn);
      if (template === 'l-bracket') {
        grossAreaMm2 = outerD * height * 0.35;
      } else if (template === 'spur-gear') {
        grossAreaMm2 = Math.PI * (rOut * rOut * 0.88 - rIn * rIn);
      }

      const netAreaMm2 = Math.max(100, grossAreaMm2 - holeArea);
      const filletFactor = 1 - Math.min(0.08, filletR * 0.008);
      const volumeCm3 = (netAreaMm2 * height * filletFactor) / 1000;
      const massG = volumeCm3 * rho;
      const surfaceAreaCm2 =
        (2 * netAreaMm2 + Math.PI * (outerD + boreD) * height) / 100;
      const polarInertiaMm4 = (Math.PI / 32) * (Math.pow(outerD, 4) - Math.pow(boreD, 4));
      const boundingVolCm3 = (outerD * outerD * height) / 1000;
      const fillRatioPct = (volumeCm3 / boundingVolCm3) * 100;

      let statusLabel = 'Parametric Constraints Valid';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (outerD - boreD < 14) {
        statusLabel = 'Thin Wall Warning (< 7 mm)';
        statusTone = 'warning';
      }

      return {
        values: {
          partTemplate: template,
          outerDiameter: round(outerD, 1),
          boreDiameter: round(boreD, 1),
          extrudeHeight: round(height, 1),
          filletRadius: round(filletR, 1),
          boltHoles: round(boltCount, 0),
          cadMaterial: material,
          volumeCm3: round(volumeCm3, 2),
          surfaceAreaCm2: round(surfaceAreaCm2, 1),
          massG: round(massG, 1),
          polarInertiaMm4: round(polarInertiaMm4, 0),
          fillRatioPct: round(fillRatioPct, 1),
        },
        steps: [
          {
            label: 'Net Extruded Volume',
            equation: 'V = [π(R² − r²) − n·πr_h²] × H / 1000',
            substitution: `D=${outerD}mm, d=${boreD}mm, H=${height}mm, n=${boltCount}`,
            result: volumeCm3.toFixed(2),
            unit: 'cm³',
          },
          {
            label: 'Component Mass',
            equation: 'm = ρ × V',
            substitution: `${rho.toFixed(2)} g/cm³ × ${volumeCm3.toFixed(2)} cm³`,
            result: massG.toFixed(1),
            unit: 'g',
          },
          {
            label: 'Polar Moment of Inertia (Annular Core)',
            equation: 'J = (π / 32) × (D⁴ − d⁴)',
            substitution: `(π / 32) × (${outerD}⁴ − ${boreD}⁴)`,
            result: (polarInertiaMm4 / 1e4).toFixed(2) + '×10⁴',
            unit: 'mm⁴',
          },
          {
            label: 'Material Envelope Utilization',
            equation: 'U = (V / V_bbox) × 100%',
            substitution: `(${volumeCm3.toFixed(2)} / ${boundingVolCm3.toFixed(2)}) × 100%`,
            result: fillRatioPct.toFixed(1),
            unit: '%',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${template} in ${material}: ${volumeCm3.toFixed(2)} cm³, mass ${massG.toFixed(1)} g, surface area ${surfaceAreaCm2.toFixed(1)} cm².`,
      };
    }

    case '3d-printing-fdm': {
      const part = String(params.printPart ?? 'planetary-gear');
      const material = String(params.filamentMaterial ?? 'PLA');
      const layerH = num(params.layerHeight, 0.20);
      const infillPct = num(params.infillDensity, 25);
      const printSpeed = num(params.printSpeed, 60);
      const nozzleTemp = num(params.nozzleTemp, 210);
      const bedTemp = num(params.bedTemp, 60);

      const partSpecMap: Record<string, { heightMm: number; solidVolCm3: number }> = {
        'calibration-cube': { heightMm: 20, solidVolCm3: 8.0 },
        'mounting-bracket': { heightMm: 32, solidVolCm3: 24.5 },
        'planetary-gear': { heightMm: 16, solidVolCm3: 18.2 },
        'cylinder-bush': { heightMm: 28, solidVolCm3: 14.8 },
      };
      const spec = partSpecMap[part] ?? partSpecMap['planetary-gear'];
      const matDensity = material === 'ABS' ? 1.04 : material === 'PETG' ? 1.27 : 1.24;

      const totalLayers = Math.ceil(spec.heightMm / layerH);
      const shellFraction = 0.32;
      const effectiveVolCm3 =
        spec.solidVolCm3 * (shellFraction + (1 - shellFraction) * (infillPct / 100));
      const filamentMassG = effectiveVolCm3 * matDensity;
      const filamentAreaMm2 = Math.PI * Math.pow(1.75 / 2, 2); // 2.405 mm2
      const filamentLengthM = (effectiveVolCm3 * 1000) / (filamentAreaMm2 * 1000);

      const lineWidth = 0.42;
      const flowRateMm3s = lineWidth * layerH * printSpeed;
      const printTimeMin = ((effectiveVolCm3 * 1000) / flowRateMm3s) * 1.45 / 60; // 1.45 overhead factor for travel/retraction
      const strengthIndex = Math.round(35 + infillPct * 0.55 + (0.28 - layerH) * 45);

      let statusLabel = 'Optimal Slicer Profile';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (flowRateMm3s > 14) {
        statusLabel = 'Volumetric Flow Limit (>14 mm³/s)';
        statusTone = 'warning';
      }
      if (
        (material === 'ABS' && nozzleTemp < 230) ||
        (material === 'PLA' && nozzleTemp > 235)
      ) {
        statusLabel = `Temperature Mismatch for ${material}`;
        statusTone = 'critical';
      }

      return {
        values: {
          printPart: part,
          filamentMaterial: material,
          layerHeight: round(layerH, 2),
          infillDensity: round(infillPct, 0),
          printSpeed: round(printSpeed, 0),
          nozzleTemp: round(nozzleTemp, 0),
          bedTemp: round(bedTemp, 0),
          totalLayers,
          effectiveVolCm3: round(effectiveVolCm3, 2),
          filamentMassG: round(filamentMassG, 1),
          filamentLengthM: round(filamentLengthM, 2),
          flowRateMm3s: round(flowRateMm3s, 2),
          printTimeMin: round(printTimeMin, 1),
          strengthIndex,
        },
        steps: [
          {
            label: 'Total Horizontal Slice Layers',
            equation: 'N_L = ⌈H_part / h_layer⌉',
            substitution: `⌈${spec.heightMm} mm / ${layerH.toFixed(2)} mm⌉`,
            result: String(totalLayers),
            unit: 'layers',
          },
          {
            label: 'Extrusion Volumetric Flow Rate',
            equation: 'Q_v = w_line × h_layer × v_print',
            substitution: `0.42 mm × ${layerH.toFixed(2)} mm × ${printSpeed} mm/s`,
            result: flowRateMm3s.toFixed(2),
            unit: 'mm³/s',
          },
          {
            label: 'Filament Mass & Spool Length (1.75 mm)',
            equation: 'm = ρ × V_eff,  L_fil = V_eff / (π × 0.875²)',
            substitution: `${matDensity} g/cm³ × ${effectiveVolCm3.toFixed(2)} cm³`,
            result: `${filamentMassG.toFixed(1)} g (${filamentLengthM.toFixed(2)} m)`,
            unit: '',
          },
          {
            label: 'Estimated Print Duration',
            equation: 't_print = 1.45 × (V_eff × 1000) / (Q_v × 60)',
            substitution: `1.45 × ${(effectiveVolCm3 * 1000).toFixed(0)} / (${flowRateMm3s.toFixed(2)} × 60)`,
            result: printTimeMin.toFixed(1),
            unit: 'min',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${totalLayers} layers at ${layerH.toFixed(2)} mm: ${filamentMassG.toFixed(1)} g ${material} (${filamentLengthM.toFixed(2)} m), est. ${printTimeMin.toFixed(1)} min.`,
      };
    }

    case 'wood-cnc-router': {
      const pattern = String(params.cncPattern ?? 'star-pocket');
      const wood = String(params.woodSpecies ?? 'teak');
      const cutterDia = num(params.cutterDiameter, 6);
      const flutes = num(params.fluteCount, 2);
      const rpm = num(params.spindleRpm, 16000);
      const feedRate = num(params.feedRate, 2000); // mm/min
      const doc = num(params.depthOfCut, 3.0); // mm
      const stepoverPct = num(params.stepoverPct, 45);

      const kcMap: Record<string, number> = {
        pine: 22, // J/cm3
        teak: 42,
        mdf: 28,
        birch: 36,
      };
      const kc = kcMap[wood] ?? 30;

      const chipLoad = feedRate / (rpm * flutes); // mm/tooth
      const surfaceSpeed = (Math.PI * cutterDia * rpm) / 1000; // m/min
      const woc = cutterDia * (stepoverPct / 100); // mm
      const mrr = (doc * woc * feedRate) / 1000; // cm3/min
      const cuttingPowerW = (kc * mrr) / 60;
      const totalDepth = 12; // mm pocket depth
      const passes = Math.ceil(totalDepth / doc);
      const pathLenMap: Record<string, number> = {
        'star-pocket': 1650,
        'contour-gear': 2100,
        'relief-wave': 2600,
        'slot-tenon': 1350,
      };
      const passLen = pathLenMap[pattern] ?? 1800;
      const machiningMin = (passLen * passes) / feedRate;

      let statusLabel = 'Optimal Chip Load';
      let statusTone: 'nominal' | 'warning' | 'critical' = 'nominal';
      if (chipLoad < 0.03) {
        statusLabel = 'Low Chip Load — Wood Scorch Risk';
        statusTone = 'warning';
      } else if (chipLoad > 0.25 || doc > cutterDia * 1.2) {
        statusLabel = 'Excess Load — Chatter / Bit Breakage';
        statusTone = 'critical';
      }

      return {
        values: {
          cncPattern: pattern,
          woodSpecies: wood,
          cutterDiameter: round(cutterDia, 0),
          fluteCount: round(flutes, 0),
          spindleRpm: round(rpm, 0),
          feedRate: round(feedRate, 0),
          depthOfCut: round(doc, 1),
          stepoverPct: round(stepoverPct, 0),
          chipLoadMm: round(chipLoad, 4),
          surfaceSpeedMMin: round(surfaceSpeed, 1),
          mrrCm3Min: round(mrr, 2),
          cuttingPowerW: round(cuttingPowerW, 1),
          depthPasses: passes,
          machiningTimeMin: round(machiningMin, 2),
        },
        steps: [
          {
            label: 'Chip Load per Tooth',
            equation: 'f_z = F / (N × Z)',
            substitution: `${feedRate} mm/min / (${rpm} RPM × ${flutes} flutes)`,
            result: chipLoad.toFixed(4),
            unit: 'mm/tooth',
          },
          {
            label: 'Peripheral Surface Cutting Speed',
            equation: 'V_c = (π × D_c × N) / 1000',
            substitution: `(π × ${cutterDia} mm × ${rpm}) / 1000`,
            result: surfaceSpeed.toFixed(1),
            unit: 'm/min',
          },
          {
            label: 'Material Removal Rate (MRR)',
            equation: 'MRR = (a_p × a_e × F) / 1000',
            substitution: `(${doc.toFixed(1)} × ${woc.toFixed(2)} × ${feedRate}) / 1000`,
            result: mrr.toFixed(2),
            unit: 'cm³/min',
          },
          {
            label: 'Spindle Cutting Power',
            equation: 'P_c = (K_c × MRR) / 60',
            substitution: `(${kc} J/cm³ × ${mrr.toFixed(2)} cm³/min) / 60`,
            result: cuttingPowerW.toFixed(1),
            unit: 'W',
          },
        ],
        statusLabel,
        statusTone,
        summaryNote: `${wood} routing with Ø${cutterDia}mm ${flutes}-flute bit: chip load ${chipLoad.toFixed(4)} mm/tooth, MRR ${mrr.toFixed(2)} cm³/min, ${passes} depth passes.`,
      };
    }
  }
}
