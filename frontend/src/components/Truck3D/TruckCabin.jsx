import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import HologramMesh from './materials/HologramMesh';
import { HOLO_COLORS } from './materials/hologramMaterials';

/**
 * Builds the cab-over-engine main body profile in XY, extruded across Z.
 */
function buildCabinShellGeometry(dims) {
  const { cabinFrontX, cabinRearX, cabinFloorY, cabinRoofY, cabinWidth } = dims;
  const shape = new THREE.Shape();

  // Start at rear bottom of cab
  shape.moveTo(cabinRearX, cabinFloorY);
  // Step up slightly for wheel arch clearance at front
  shape.lineTo(cabinFrontX - 0.16, cabinFloorY);
  // Lower front nose chamfer
  shape.lineTo(cabinFrontX, cabinFloorY + 0.18);
  // Vertical grille face
  shape.lineTo(cabinFrontX, cabinFloorY + 0.92);
  // Sloped windshield face
  shape.lineTo(cabinFrontX - 0.24, cabinRoofY - 0.14);
  // Upper brow curve to roof
  shape.lineTo(cabinFrontX - 0.42, cabinRoofY);
  // Flat roof line to rear bulkhead
  shape.lineTo(cabinRearX + 0.08, cabinRoofY);
  shape.lineTo(cabinRearX, cabinRoofY - 0.08);
  shape.closePath();

  const depth = cabinWidth - 0.08;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Center extrusion around Z = 0
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Builds the aerodynamic roof wind deflector fairing (as seen in reference image).
 */
function buildRoofDeflectorGeometry(dims) {
  const { cabinFrontX, cabinRearX, cabinRoofY, roofDeflectorPeakY, cabinWidth } =
    dims;
  const shape = new THREE.Shape();
  shape.moveTo(cabinRearX, cabinRoofY);
  shape.lineTo(cabinFrontX - 0.56, cabinRoofY);
  shape.quadraticCurveTo(
    cabinFrontX - 1.15,
    roofDeflectorPeakY + 0.05,
    cabinRearX,
    roofDeflectorPeakY
  );
  shape.closePath();

  const depth = cabinWidth - 0.22;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Stepped side door window silhouette matching modern COE cab beltline.
 */
function buildSideWindowGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, -0.22);
  shape.lineTo(0.24, -0.30); // lower forward dip
  shape.lineTo(0.42, -0.24);
  shape.lineTo(0.32, 0.28);
  shape.lineTo(-0.34, 0.28);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.015);
  return geo;
}

/**
 * A. Cabin:
 * - Front cabin shell & aerodynamic roof deflector
 * - Raked windshield & stepped side windows
 * - Doors, boarding steps, door handles
 * - Tiered front grille, headlights, heavy bumper
 * - Dual-arm mirrors + kerb mirror
 * - Interior seats, steering wheel & dashboard silhouette
 */
export default function TruckCabin() {
  const dims = VEHICLE_PROFILE.dimensions;

  const geometries = useMemo(() => {
    const shellGeo = buildCabinShellGeometry(dims);
    const roofDeflectorGeo = buildRoofDeflectorGeometry(dims);
    const sideWindowGeo = buildSideWindowGeometry();

    // Windshield tilted panel
    const windshieldGeo = new THREE.BoxGeometry(0.04, 0.84, dims.cabinWidth - 0.28);

    // Door outline frame panel
    const doorPanelGeo = new THREE.BoxGeometry(1.12, 1.46, 0.035);
    const doorHandleGeo = new THREE.BoxGeometry(0.14, 0.04, 0.04);
    const stepGeo = new THREE.BoxGeometry(0.46, 0.04, 0.14);

    // Front grille slats + frame
    const grilleFrameGeo = new THREE.BoxGeometry(0.05, 0.68, dims.cabinWidth - 0.64);
    const grilleSlatGeo = new THREE.BoxGeometry(0.06, 0.04, dims.cabinWidth - 0.74);

    // Bumper + corner deflectors + headlights
    const bumperGeo = new THREE.BoxGeometry(0.22, 0.34, dims.cabinWidth + 0.04);
    const headlightGeo = new THREE.BoxGeometry(0.09, 0.17, 0.34);
    const cornerDeflectorGeo = new THREE.BoxGeometry(0.18, 0.62, 0.12);

    // Mirrors
    const mirrorHousingGeo = new THREE.BoxGeometry(0.10, 0.34, 0.16);
    const mirrorSpotterGeo = new THREE.BoxGeometry(0.08, 0.15, 0.14);
    const mirrorArmGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8);
    mirrorArmGeo.rotateX(Math.PI / 2);

    // Cabin interior details (visible in hologram!)
    const seatBackGeo = new THREE.BoxGeometry(0.12, 0.68, 0.44);
    const seatBaseGeo = new THREE.BoxGeometry(0.46, 0.12, 0.46);
    const steeringWheelGeo = new THREE.TorusGeometry(0.18, 0.022, 8, 20);
    steeringWheelGeo.rotateY(Math.PI / 2);
    const steeringColGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8);
    const dashGeo = new THREE.BoxGeometry(0.38, 0.32, dims.cabinWidth - 0.36);

    return {
      shellGeo,
      roofDeflectorGeo,
      sideWindowGeo,
      windshieldGeo,
      doorPanelGeo,
      doorHandleGeo,
      stepGeo,
      grilleFrameGeo,
      grilleSlatGeo,
      bumperGeo,
      headlightGeo,
      cornerDeflectorGeo,
      mirrorHousingGeo,
      mirrorSpotterGeo,
      mirrorArmGeo,
      seatBackGeo,
      seatBaseGeo,
      steeringWheelGeo,
      steeringColGeo,
      dashGeo,
    };
  }, [dims]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const halfW = dims.cabinWidth / 2;
  const frontX = dims.cabinFrontX;
  const floorY = dims.cabinFloorY;

  return (
    <group name="TruckCabin">
      {/* Main Front Cabin Shell */}
      <HologramMesh
        name="FrontCabinShell"
        geometry={geometries.shellGeo}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.11}
        edgeOpacity={0.88}
        edgeThreshold={16}
      />

      {/* Aerodynamic Roof Deflector */}
      <HologramMesh
        name="CabinRoofDeflector"
        geometry={geometries.roofDeflectorGeo}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyanBright}
        baseOpacity={0.12}
        edgeOpacity={0.86}
      />

      {/* Windshield */}
      <HologramMesh
        name="Windshield"
        geometry={geometries.windshieldGeo}
        position={[frontX - 0.12, dims.cabinRoofY - 0.56, 0]}
        rotation={[0, 0, 0.24]}
        surfaceColor={HOLO_COLORS.cyan}
        edgeColor={HOLO_COLORS.cyanBright}
        baseOpacity={0.14}
        edgeOpacity={0.95}
      />

      {/* Side Doors, Stepped Windows, Door Handles, Steps & Mirrors */}
      {[-1, 1].map((side) => {
        const label = side > 0 ? 'Right' : 'Left';
        const zWall = side * (halfW - 0.01);
        return (
          <group key={`cab-side-${label}`} name={`CabinSide_${label}`}>
            <HologramMesh
              name={`DoorPanel_${label}`}
              geometry={geometries.doorPanelGeo}
              position={[2.56, floorY + 0.82, zWall]}
              surfaceColor={HOLO_COLORS.blueDeep}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.08}
              edgeOpacity={0.8}
            />
            <HologramMesh
              name={`SideWindow_${label}`}
              geometry={geometries.sideWindowGeo}
              position={[2.68, floorY + 1.24, zWall]}
              surfaceColor={HOLO_COLORS.cyan}
              edgeColor={HOLO_COLORS.cyanBright}
              baseOpacity={0.15}
              edgeOpacity={0.92}
            />
            <HologramMesh
              name={`DoorHandle_${label}`}
              geometry={geometries.doorHandleGeo}
              position={[2.16, floorY + 0.78, side * (halfW + 0.02)]}
              surfaceColor={HOLO_COLORS.green}
              edgeColor={HOLO_COLORS.green}
              baseOpacity={0.35}
              edgeOpacity={0.95}
            />
            {/* Boarding Steps */}
            <HologramMesh
              name={`CabinStepUpper_${label}`}
              geometry={geometries.stepGeo}
              position={[2.76, floorY - 0.08, side * (halfW - 0.06)]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.22}
              edgeOpacity={0.9}
            />
            <HologramMesh
              name={`CabinStepLower_${label}`}
              geometry={geometries.stepGeo}
              position={[2.76, floorY - 0.34, side * (halfW - 0.02)]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.22}
              edgeOpacity={0.9}
            />
            {/* Corner Aerodynamic Deflectors */}
            <HologramMesh
              name={`CornerDeflector_${label}`}
              geometry={geometries.cornerDeflectorGeo}
              position={[frontX - 0.04, floorY + 0.62, side * (halfW - 0.08)]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyanBright}
              baseOpacity={0.15}
              edgeOpacity={0.85}
            />
            {/* Side Wing Mirrors */}
            <group
              name={`SideMirror_${label}`}
              position={[frontX - 0.34, floorY + 1.32, side * (halfW + 0.22)]}
            >
              <HologramMesh
                name={`MirrorMain_${label}`}
                geometry={geometries.mirrorHousingGeo}
                surfaceColor={HOLO_COLORS.blue}
                edgeColor={HOLO_COLORS.cyanBright}
                baseOpacity={0.22}
                edgeOpacity={0.95}
              />
              <HologramMesh
                name={`MirrorSpotter_${label}`}
                geometry={geometries.mirrorSpotterGeo}
                position={[0, -0.27, 0]}
                surfaceColor={HOLO_COLORS.blue}
                edgeColor={HOLO_COLORS.cyan}
                baseOpacity={0.2}
                edgeOpacity={0.9}
              />
              <HologramMesh
                name={`MirrorArmTop_${label}`}
                geometry={geometries.mirrorArmGeo}
                position={[0, 0.18, -side * 0.12]}
                surfaceColor={HOLO_COLORS.cyan}
                edgeColor={HOLO_COLORS.cyan}
                baseOpacity={0.25}
                edgeOpacity={0.9}
              />
              <HologramMesh
                name={`MirrorArmBottom_${label}`}
                geometry={geometries.mirrorArmGeo}
                position={[0, -0.18, -side * 0.12]}
                surfaceColor={HOLO_COLORS.cyan}
                edgeColor={HOLO_COLORS.cyan}
                baseOpacity={0.25}
                edgeOpacity={0.9}
              />
            </group>
          </group>
        );
      })}

      {/* Tiered Front Grille */}
      <group name="FrontGrille">
        <HologramMesh
          name="GrilleFrame"
          geometry={geometries.grilleFrameGeo}
          position={[frontX + 0.01, floorY + 0.56, 0]}
          surfaceColor={HOLO_COLORS.blueDeep}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.14}
          edgeOpacity={0.9}
        />
        {[0.78, 0.67, 0.56, 0.45, 0.34].map((offsetY, idx) => (
          <HologramMesh
            key={`slat-${idx}`}
            name={`GrilleSlat_${idx}`}
            geometry={geometries.grilleSlatGeo}
            position={[frontX + 0.03, floorY + offsetY, 0]}
            surfaceColor={HOLO_COLORS.cyan}
            edgeColor={HOLO_COLORS.cyanBright}
            baseOpacity={0.22}
            edgeOpacity={0.95}
          />
        ))}
      </group>

      {/* Heavy Front Bumper & Headlights */}
      <group name="FrontBumperAndLights">
        <HologramMesh
          name="FrontBumper"
          geometry={geometries.bumperGeo}
          position={[frontX - 0.03, floorY - 0.14, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.18}
          edgeOpacity={0.95}
        />
        {[-1, 1].map((side) => (
          <HologramMesh
            key={`headlight-${side}`}
            name={`Headlight_${side > 0 ? 'Right' : 'Left'}`}
            geometry={geometries.headlightGeo}
            position={[frontX + 0.04, floorY - 0.08, side * (halfW - 0.32)]}
            surfaceColor={HOLO_COLORS.cyanBright}
            edgeColor={HOLO_COLORS.cyanBright}
            baseOpacity={0.34}
            edgeOpacity={1.0}
            emissiveIntensity={1.15}
          />
        ))}
      </group>

      {/* Cabin Interior Silhouettes (Seats, Dashboard, Steering Wheel) */}
      <group name="CabinInterior">
        <HologramMesh
          name="DashboardConsole"
          geometry={geometries.dashGeo}
          position={[frontX - 0.32, floorY + 0.62, 0]}
          surfaceColor={HOLO_COLORS.blueDeep}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.12}
          edgeOpacity={0.65}
        />
        {[-0.56, 0.56].map((zPos, i) => (
          <group key={`seat-${i}`} position={[2.46, floorY + 0.35, zPos]}>
            <HologramMesh
              name={`SeatBase_${i}`}
              geometry={geometries.seatBaseGeo}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.1}
              edgeOpacity={0.55}
            />
            <HologramMesh
              name={`SeatBack_${i}`}
              geometry={geometries.seatBackGeo}
              position={[-0.18, 0.36, 0]}
              rotation={[0, 0, 0.12]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.1}
              edgeOpacity={0.55}
            />
          </group>
        ))}
        {/* Steering Wheel & Column (right-hand drive typical for India/Ashok Leyland) */}
        <HologramMesh
          name="SteeringWheel"
          geometry={geometries.steeringWheelGeo}
          position={[2.92, floorY + 0.88, 0.56]}
          rotation={[0, 0, -0.45]}
          surfaceColor={HOLO_COLORS.cyan}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.25}
          edgeOpacity={0.85}
        />
        <HologramMesh
          name="SteeringColumn"
          geometry={geometries.steeringColGeo}
          position={[3.04, floorY + 0.72, 0.56]}
          rotation={[0, 0, -0.55]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.2}
          edgeOpacity={0.75}
        />
      </group>
    </group>
  );
}
