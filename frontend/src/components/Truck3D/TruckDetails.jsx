import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import HologramMesh from './materials/HologramMesh';
import { HOLO_COLORS } from './materials/hologramMaterials';

/**
 * E. Additional Mechanical Details & Reference Holographic Traces:
 * - Engine block, valve cover, turbo/intake & radiator inside front cab
 * - Exhaust DPF/muffler assembly & tailpipe
 * - Fuel tank with mounting straps & filler cap
 * - Battery compartment & twin air brake tanks
 * - Arched wheel fenders / mudguards
 * - Holographic green-cyan wiring harness lines
 */
export default function TruckDetails() {
  const dims = VEHICLE_PROFILE.dimensions;

  const geometries = useMemo(() => {
    // Engine assembly
    const engineBlockGeo = new THREE.BoxGeometry(0.92, 0.56, 0.52);
    const valveCoverGeo = new THREE.BoxGeometry(0.84, 0.14, 0.34);
    const radiatorGeo = new THREE.BoxGeometry(0.10, 0.68, 0.78);
    const turboGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14);
    turboGeo.rotateZ(Math.PI / 2);

    // Fuel Tank (right side chassis)
    const fuelTankGeo = new THREE.BoxGeometry(1.12, 0.44, 0.48);
    const strapGeo = new THREE.BoxGeometry(0.05, 0.47, 0.50);
    const fuelCapGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12);

    // Battery Compartment & Air Tanks (left side chassis)
    const batteryBoxGeo = new THREE.BoxGeometry(0.56, 0.32, 0.36);
    const airTankGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.66, 14);
    airTankGeo.rotateZ(Math.PI / 2);

    // Exhaust Muffler & Tailpipe
    const mufflerGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.78, 16);
    mufflerGeo.rotateZ(Math.PI / 2);
    const exhaustPipeGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.85, 10);
    exhaustPipeGeo.rotateZ(Math.PI / 2);

    // Arched Rear Fender Mudguard (half cylinder shell)
    const rearFenderGeo = new THREE.CylinderGeometry(
      dims.wheelRadius + 0.13,
      dims.wheelRadius + 0.13,
      0.66,
      20,
      1,
      true,
      0,
      Math.PI
    );
    rearFenderGeo.rotateZ(Math.PI / 2);
    rearFenderGeo.rotateY(Math.PI / 2);

    // Front Wheel Arch Flare
    const frontArchGeo = new THREE.CylinderGeometry(
      dims.wheelRadius + 0.12,
      dims.wheelRadius + 0.12,
      0.32,
      18,
      1,
      true,
      0,
      Math.PI
    );
    frontArchGeo.rotateZ(Math.PI / 2);
    frontArchGeo.rotateY(Math.PI / 2);

    return {
      engineBlockGeo,
      valveCoverGeo,
      radiatorGeo,
      turboGeo,
      fuelTankGeo,
      strapGeo,
      fuelCapGeo,
      batteryBoxGeo,
      airTankGeo,
      mufflerGeo,
      exhaustPipeGeo,
      rearFenderGeo,
      frontArchGeo,
    };
  }, [dims.wheelRadius]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const wiringHarnesses = useMemo(
    () => [
      // Engine -> Cab B-pillar ESP32 -> Roof GPS/Comms
      [
        [2.65, 1.32, 0.15],
        [2.15, 1.32, 0.35],
        [1.62, 1.55, 0.90],
        [1.62, 1.92, 0.92],
        [1.62, 2.72, 0.72],
        [1.72, 2.72, -0.58],
        [2.42, 3.04, 0.0],
      ],
      // ESP32 -> Chassis Spine -> Rear Axle Load Sensor
      [
        [1.62, 1.92, 0.92],
        [1.52, 0.94, 0.45],
        [0.42, 0.94, 0.42],
        [-1.05, 0.94, 0.38],
        [-2.20, 0.74, 0.0],
      ],
      // ESP32 -> Front Axle Load Sensor
      [
        [1.62, 1.92, 0.92],
        [1.78, 0.95, 0.42],
        [2.15, 0.72, 0.0],
      ],
      // ESP32 -> Left Battery Pack
      [
        [1.62, 1.92, 0.92],
        [1.48, 0.96, 0.0],
        [0.42, 0.78, -0.78],
      ],
    ],
    []
  );

  return (
    <group name="TruckMechanicalDetails">
      {/* Engine Representation inside Front Cabin */}
      <group name="EngineAssembly">
        <HologramMesh
          name="EngineBlock"
          geometry={geometries.engineBlockGeo}
          position={[2.46, 1.18, 0]}
          surfaceColor={HOLO_COLORS.greenSoft}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.2}
          edgeOpacity={0.95}
          emissiveIntensity={0.75}
        />
        <HologramMesh
          name="EngineValveCover"
          geometry={geometries.valveCoverGeo}
          position={[2.46, 1.52, 0]}
          surfaceColor={HOLO_COLORS.green}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.26}
          edgeOpacity={0.95}
        />
        <HologramMesh
          name="EngineTurbo"
          geometry={geometries.turboGeo}
          position={[2.32, 1.32, 0.32]}
          surfaceColor={HOLO_COLORS.cyan}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.25}
          edgeOpacity={0.9}
        />
        <HologramMesh
          name="FrontRadiator"
          geometry={geometries.radiatorGeo}
          position={[3.18, 1.32, 0]}
          surfaceColor={HOLO_COLORS.cyan}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.18}
          edgeOpacity={0.9}
        />
      </group>

      {/* Fuel Tank (Right Chassis Side) */}
      <group name="FuelTankAssembly" position={[0.15, 0.74, 0.76]}>
        <HologramMesh
          name="FuelTankBody"
          geometry={geometries.fuelTankGeo}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.18}
          edgeOpacity={0.9}
        />
        {[-0.32, 0.32].map((xOff, i) => (
          <HologramMesh
            key={`strap-${i}`}
            name={`FuelTankStrap_${i}`}
            geometry={geometries.strapGeo}
            position={[xOff, 0, 0]}
            surfaceColor={HOLO_COLORS.cyan}
            edgeColor={HOLO_COLORS.cyanBright}
            baseOpacity={0.25}
            edgeOpacity={0.95}
          />
        ))}
        <HologramMesh
          name="FuelFillerCap"
          geometry={geometries.fuelCapGeo}
          position={[0.38, 0.24, 0.14]}
          surfaceColor={HOLO_COLORS.green}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.35}
          edgeOpacity={0.95}
        />
      </group>

      {/* Battery Compartment & Air Brake Tanks (Left Chassis Side) */}
      <group name="BatteryAndAirSystem">
        <HologramMesh
          name="BatteryCompartment"
          geometry={geometries.batteryBoxGeo}
          position={[0.42, 0.78, -0.78]}
          surfaceColor={HOLO_COLORS.greenSoft}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.22}
          edgeOpacity={0.95}
          emissiveIntensity={0.8}
        />
        <HologramMesh
          name="AirBrakeTank_1"
          geometry={geometries.airTankGeo}
          position={[-0.45, 0.76, -0.66]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.18}
          edgeOpacity={0.85}
        />
        <HologramMesh
          name="AirBrakeTank_2"
          geometry={geometries.airTankGeo}
          position={[-0.45, 0.76, -0.90]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.18}
          edgeOpacity={0.85}
        />
      </group>

      {/* Exhaust Aftertreatment Muffler & Tailpipe */}
      <group name="ExhaustSystem">
        <HologramMesh
          name="ExhaustMuffler"
          geometry={geometries.mufflerGeo}
          position={[1.05, 0.68, 0.72]}
          surfaceColor={HOLO_COLORS.blueDeep}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.2}
          edgeOpacity={0.88}
        />
        <HologramMesh
          name="ExhaustTailpipe"
          geometry={geometries.exhaustPipeGeo}
          position={[1.65, 0.68, 0.62]}
          rotation={[0, 0.18, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.2}
          edgeOpacity={0.88}
        />
      </group>

      {/* Wheel Arches & Mudguards */}
      <group name="WheelMudguards">
        {[-1, 1].map((side) => (
          <group key={`fender-${side}`}>
            <HologramMesh
              name={`FrontWheelArch_${side > 0 ? 'Right' : 'Left'}`}
              geometry={geometries.frontArchGeo}
              position={[dims.frontAxleX, dims.wheelRadius, side * 1.03]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.12}
              edgeOpacity={0.82}
            />
            <HologramMesh
              name={`RearWheelFender_${side > 0 ? 'Right' : 'Left'}`}
              geometry={geometries.rearFenderGeo}
              position={[dims.rearAxleX, dims.wheelRadius + 0.02, side * 1.02]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyanBright}
              baseOpacity={0.13}
              edgeOpacity={0.86}
            />
          </group>
        ))}
      </group>

      {/* Holographic Internal Telemetry Wiring Traces */}
      <group name="TelemetryWiringHarness">
        {wiringHarnesses.map((pts, idx) => (
          <Line
            key={`harness-${idx}`}
            points={pts}
            color={HOLO_COLORS.green}
            lineWidth={1.3}
            transparent
            opacity={0.72}
          />
        ))}
      </group>
    </group>
  );
}
