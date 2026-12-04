import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import HologramMesh from './materials/HologramMesh';
import { HOLO_COLORS } from './materials/hologramMaterials';

/**
 * Creates a sculpted radial commercial tyre profile via LatheGeometry.
 */
function buildTireGeometry(outerR, rimR, width) {
  const hw = width / 2;
  const shoulderW = hw * 0.84;
  const points = [
    new THREE.Vector2(rimR, -hw * 0.88),
    new THREE.Vector2(rimR + (outerR - rimR) * 0.48, -hw),
    new THREE.Vector2(outerR - 0.025, -shoulderW),
    new THREE.Vector2(outerR, -shoulderW * 0.7),
    new THREE.Vector2(outerR, shoulderW * 0.7),
    new THREE.Vector2(outerR - 0.025, shoulderW),
    new THREE.Vector2(rimR + (outerR - rimR) * 0.48, hw),
    new THREE.Vector2(rimR, hw * 0.88),
    new THREE.Vector2(rimR, -hw * 0.88),
  ];
  const geo = new THREE.LatheGeometry(points, 28);
  // Rotate so wheel axis aligns with Z
  geo.rotateX(Math.PI / 2);
  return geo;
}

function WheelAssembly({
  name,
  position,
  isRightSide,
  isDual = false,
  geometries,
}) {
  const sideSign = isRightSide ? 1 : -1;
  const boltRadius = VEHICLE_PROFILE.dimensions.rimRadius * 0.56;
  const boltCount = 10;

  const boltPositions = useMemo(() => {
    return Array.from({ length: boltCount }, (_, idx) => {
      const angle = (idx / boltCount) * Math.PI * 2;
      return [
        Math.cos(angle) * boltRadius,
        Math.sin(angle) * boltRadius,
        sideSign * (isDual ? 0.145 : 0.085),
      ];
    });
  }, [boltRadius, sideSign, isDual]);

  return (
    <group name={name} position={position}>
      {/* Tyre */}
      <HologramMesh
        name={`${name}_Tyre`}
        geometry={geometries.tireGeo}
        surfaceColor={HOLO_COLORS.blueDeep}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.14}
        edgeOpacity={0.82}
        edgeThreshold={22}
      />

      {/* Rim Barrel */}
      <HologramMesh
        name={`${name}_Rim`}
        geometry={geometries.rimGeo}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyanBright}
        baseOpacity={0.2}
        edgeOpacity={0.92}
      />

      {/* Central Hub */}
      <HologramMesh
        name={`${name}_Hub`}
        geometry={geometries.hubGeo}
        position={[0, 0, sideSign * (isDual ? 0.09 : 0.03)]}
        surfaceColor={HOLO_COLORS.cyan}
        edgeColor={HOLO_COLORS.cyanBright}
        baseOpacity={0.28}
        edgeOpacity={0.95}
      />

      {/* Visible Radial Lug Bolts */}
      {boltPositions.map((bPos, idx) => (
        <HologramMesh
          key={`bolt-${idx}`}
          name={`${name}_Bolt_${idx}`}
          geometry={geometries.boltGeo}
          position={bPos}
          surfaceColor={HOLO_COLORS.green}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.4}
          edgeOpacity={0.95}
          edgeThreshold={12}
        />
      ))}
    </group>
  );
}

/**
 * D. Wheels:
 * - Front single wheels (left & right)
 * - Rear dual wheels (inner & outer on left & right)
 * - Sculpted tyres, rims, hubs, and 10 radial lug bolts per wheel face
 */
export default function TruckWheels() {
  const dims = VEHICLE_PROFILE.dimensions;

  const geometries = useMemo(() => {
    const tireGeo = buildTireGeometry(
      dims.wheelRadius,
      dims.rimRadius,
      dims.tireWidth
    );

    const rimGeo = new THREE.CylinderGeometry(
      dims.rimRadius,
      dims.rimRadius,
      dims.tireWidth * 0.74,
      24,
      1,
      true
    );
    rimGeo.rotateX(Math.PI / 2);

    const hubGeo = new THREE.CylinderGeometry(
      dims.rimRadius * 0.42,
      dims.rimRadius * 0.48,
      0.14,
      16
    );
    hubGeo.rotateX(Math.PI / 2);

    const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.038, 6);
    boltGeo.rotateX(Math.PI / 2);

    return { tireGeo, rimGeo, hubGeo, boltGeo };
  }, [dims]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const frontZ = dims.frontAxleTrackWidth / 2;
  const rearOuterZ = dims.rearAxleTrackWidth / 2 + 0.16;
  const rearInnerZ = dims.rearAxleTrackWidth / 2 - 0.17;
  const yCenter = dims.wheelRadius;

  return (
    <group name="TruckWheels">
      {/* Front Steering Wheels */}
      <WheelAssembly
        name="FrontWheelLeft"
        position={[dims.frontAxleX, yCenter, -frontZ]}
        isRightSide={false}
        geometries={geometries}
      />
      <WheelAssembly
        name="FrontWheelRight"
        position={[dims.frontAxleX, yCenter, frontZ]}
        isRightSide={true}
        geometries={geometries}
      />

      {/* Rear Dual Wheels - Left */}
      <WheelAssembly
        name="RearWheelLeftInner"
        position={[dims.rearAxleX, yCenter, -rearInnerZ]}
        isRightSide={false}
        isDual={false}
        geometries={geometries}
      />
      <WheelAssembly
        name="RearWheelLeftOuter"
        position={[dims.rearAxleX, yCenter, -rearOuterZ]}
        isRightSide={false}
        isDual={true}
        geometries={geometries}
      />

      {/* Rear Dual Wheels - Right */}
      <WheelAssembly
        name="RearWheelRightInner"
        position={[dims.rearAxleX, yCenter, rearInnerZ]}
        isRightSide={true}
        isDual={false}
        geometries={geometries}
      />
      <WheelAssembly
        name="RearWheelRightOuter"
        position={[dims.rearAxleX, yCenter, rearOuterZ]}
        isRightSide={true}
        isDual={true}
        geometries={geometries}
      />
    </group>
  );
}
