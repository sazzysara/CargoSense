import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import { useTwinStore } from '../../store/useTwinStore';
import HologramMesh from './materials/HologramMesh';
import { HOLO_COLORS } from './materials/hologramMaterials';

/**
 * B. Cargo Body:
 * - Cargo platform & sub-frame runners
 * - Framed side panels with vertical stakes & horizontal slats
 * - Front headboard bulkhead & rear portal structure
 * - Toggleable via Dashboard "Cargo" button so chassis/drivetrain can be inspected freely
 */
export default function TruckCargoBody() {
  const showCargoBody = useTwinStore((s) => s.showCargoBody);
  const dims = VEHICLE_PROFILE.dimensions;

  const cargoLength = dims.cargoFrontX - dims.cargoRearX;
  const cargoCenterX = (dims.cargoFrontX + dims.cargoRearX) / 2;

  const geometries = useMemo(() => {
    const bedGeo = new THREE.BoxGeometry(cargoLength, 0.08, dims.cargoWidth);
    const runnerGeo = new THREE.BoxGeometry(
      cargoLength - 0.08,
      0.11,
      0.08
    );
    const sidePanelGeo = new THREE.BoxGeometry(
      cargoLength,
      dims.cargoWallHeight,
      0.04
    );
    const stakePostGeo = new THREE.BoxGeometry(
      0.06,
      dims.cargoWallHeight + 0.04,
      0.06
    );
    const railBarGeo = new THREE.BoxGeometry(cargoLength, 0.05, 0.05);
    const headboardGeo = new THREE.BoxGeometry(
      0.05,
      dims.cargoWallHeight,
      dims.cargoWidth
    );
    const rearFramePostGeo = new THREE.BoxGeometry(
      0.08,
      dims.cargoWallHeight + 0.06,
      0.08
    );
    const rearHeaderGeo = new THREE.BoxGeometry(
      0.08,
      0.08,
      dims.cargoWidth
    );
    const rearDoorGeo = new THREE.BoxGeometry(
      0.04,
      dims.cargoWallHeight - 0.1,
      dims.cargoWidth / 2 - 0.06
    );
    const underrunBarGeo = new THREE.BoxGeometry(0.1, 0.1, dims.cargoWidth - 0.16);

    return {
      bedGeo,
      runnerGeo,
      sidePanelGeo,
      stakePostGeo,
      railBarGeo,
      headboardGeo,
      rearFramePostGeo,
      rearHeaderGeo,
      rearDoorGeo,
      underrunBarGeo,
    };
  }, [cargoLength, dims.cargoWidth, dims.cargoWallHeight]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  if (!showCargoBody) return null;

  const halfW = dims.cargoWidth / 2;
  const floorY = dims.cargoFloorY;
  const wallMidY = floorY + dims.cargoWallHeight / 2;
  const stakeXs = [-3.58, -2.62, -1.68, -0.74, 0.2, 1.12];

  return (
    <group name="TruckCargoBody">
      {/* Main Cargo Platform Bed */}
      <HologramMesh
        name="CargoPlatform"
        geometry={geometries.bedGeo}
        position={[cargoCenterX, floorY, 0]}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.14}
        edgeOpacity={0.85}
      />

      {/* Sub-frame Longitudinal Runners */}
      {[-dims.chassisRailSpacing / 2, dims.chassisRailSpacing / 2].map(
        (zPos, idx) => (
          <HologramMesh
            key={`runner-${idx}`}
            name={`CargoSubframeRunner_${idx}`}
            geometry={geometries.runnerGeo}
            position={[cargoCenterX, floorY - 0.08, zPos]}
            surfaceColor={HOLO_COLORS.blueDeep}
            edgeColor={HOLO_COLORS.cyan}
            baseOpacity={0.18}
            edgeOpacity={0.8}
          />
        )
      )}

      {/* Side Panels & Vertical Support Stakes */}
      {[-1, 1].map((side) => {
        const label = side > 0 ? 'Right' : 'Left';
        const zPos = side * (halfW - 0.02);
        return (
          <group key={`cargo-side-${label}`} name={`CargoSide_${label}`}>
            <HologramMesh
              name={`CargoSidePanel_${label}`}
              geometry={geometries.sidePanelGeo}
              position={[cargoCenterX, wallMidY, zPos]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.06}
              edgeOpacity={0.7}
            />
            {stakeXs.map((xPos, idx) => (
              <HologramMesh
                key={`stake-${label}-${idx}`}
                name={`CargoStake_${label}_${idx}`}
                geometry={geometries.stakePostGeo}
                position={[xPos, wallMidY, zPos]}
                surfaceColor={HOLO_COLORS.blue}
                edgeColor={HOLO_COLORS.cyanBright}
                baseOpacity={0.18}
                edgeOpacity={0.88}
              />
            ))}
            {/* Horizontal Support Ribs */}
            {[0.45, 0.95, 1.45, dims.cargoWallHeight].map((hOff, rIdx) => (
              <HologramMesh
                key={`rail-${label}-${rIdx}`}
                name={`CargoSideRail_${label}_${rIdx}`}
                geometry={geometries.railBarGeo}
                position={[cargoCenterX, floorY + hOff, zPos]}
                surfaceColor={HOLO_COLORS.cyan}
                edgeColor={HOLO_COLORS.cyan}
                baseOpacity={0.16}
                edgeOpacity={0.82}
              />
            ))}
          </group>
        );
      })}

      {/* Front Headboard Bulkhead */}
      <HologramMesh
        name="CargoFrontHeadboard"
        geometry={geometries.headboardGeo}
        position={[dims.cargoFrontX, wallMidY, 0]}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.09}
        edgeOpacity={0.82}
      />

      {/* Rear Portal Frame & Twin Cargo Doors */}
      <group name="CargoRearStructure">
        {[-1, 1].map((side) => (
          <group key={`rear-${side}`}>
            <HologramMesh
              name={`RearCornerPost_${side > 0 ? 'Right' : 'Left'}`}
              geometry={geometries.rearFramePostGeo}
              position={[dims.cargoRearX, wallMidY, side * (halfW - 0.04)]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyanBright}
              baseOpacity={0.22}
              edgeOpacity={0.92}
            />
            <HologramMesh
              name={`RearCargoDoor_${side > 0 ? 'Right' : 'Left'}`}
              geometry={geometries.rearDoorGeo}
              position={[dims.cargoRearX, wallMidY, side * (halfW / 2 - 0.02)]}
              surfaceColor={HOLO_COLORS.blueDeep}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.08}
              edgeOpacity={0.78}
            />
          </group>
        ))}
        <HologramMesh
          name="RearPortalHeader"
          geometry={geometries.rearHeaderGeo}
          position={[dims.cargoRearX, floorY + dims.cargoWallHeight, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.2}
          edgeOpacity={0.92}
        />
        {/* Rear Underrun Protection Guard */}
        <HologramMesh
          name="RearUnderrunGuard"
          geometry={geometries.underrunBarGeo}
          position={[dims.cargoRearX - 0.05, 0.52, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.2}
          edgeOpacity={0.88}
        />
      </group>
    </group>
  );
}
