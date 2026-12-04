import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import HologramMesh from './materials/HologramMesh';
import { HOLO_COLORS } from './materials/hologramMaterials';

/**
 * C. Chassis:
 * - Main longitudinal chassis rails
 * - Cross members
 * - Front steering axle + leaf springs + shocks
 * - Rear drive axle + differential housing + leaf springs + shocks
 * - Transmission & propeller drive shaft
 */
export default function TruckChassis() {
  const dims = VEHICLE_PROFILE.dimensions;

  const geometries = useMemo(() => {
    const railLength = dims.chassisFrontX - dims.chassisRearX;
    const railGeo = new THREE.BoxGeometry(
      railLength,
      dims.chassisRailHeight,
      dims.chassisRailWidth
    );

    const crossMemberGeo = new THREE.BoxGeometry(
      0.09,
      dims.chassisRailHeight * 0.72,
      dims.chassisRailSpacing - dims.chassisRailWidth
    );

    const frontAxleBeamGeo = new THREE.BoxGeometry(
      0.11,
      0.11,
      dims.frontAxleTrackWidth - 0.14
    );

    const rearAxleTubeGeo = new THREE.CylinderGeometry(
      0.075,
      0.075,
      dims.rearAxleTrackWidth - 0.1,
      16
    );
    rearAxleTubeGeo.rotateX(Math.PI / 2);

    const diffHousingGeo = new THREE.SphereGeometry(0.19, 18, 14);
    diffHousingGeo.scale(1.1, 1.0, 1.15);

    const leafSpringGeo = new THREE.BoxGeometry(1.18, 0.08, 0.085);
    const shockGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.36, 10);

    const gearboxGeo = new THREE.BoxGeometry(0.68, 0.34, 0.36);

    // Propeller drive shaft connecting gearbox output to rear differential
    const propShaftLength = Math.abs(dims.rearAxleX - 0.85);
    const propShaftGeo = new THREE.CylinderGeometry(
      0.042,
      0.042,
      propShaftLength,
      12
    );
    propShaftGeo.rotateZ(Math.PI / 2);

    const uJointGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.11, 12);
    uJointGeo.rotateZ(Math.PI / 2);

    return {
      railGeo,
      crossMemberGeo,
      frontAxleBeamGeo,
      rearAxleTubeGeo,
      diffHousingGeo,
      leafSpringGeo,
      shockGeo,
      gearboxGeo,
      propShaftGeo,
      uJointGeo,
    };
  }, [dims]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const railCenterX = (dims.chassisFrontX + dims.chassisRearX) / 2;
  const railCenterY = dims.chassisTopY - dims.chassisRailHeight / 2;
  const halfRailZ = dims.chassisRailSpacing / 2;

  const crossMemberXs = [3.35, 2.55, 1.35, 0.2, -0.95, -2.2, -3.55];

  return (
    <group name="TruckChassis">
      {/* Main Longitudinal Rails */}
      <HologramMesh
        name="ChassisRailLeft"
        geometry={geometries.railGeo}
        position={[railCenterX, railCenterY, -halfRailZ]}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.18}
        edgeOpacity={0.9}
      />
      <HologramMesh
        name="ChassisRailRight"
        geometry={geometries.railGeo}
        position={[railCenterX, railCenterY, halfRailZ]}
        surfaceColor={HOLO_COLORS.blue}
        edgeColor={HOLO_COLORS.cyan}
        baseOpacity={0.18}
        edgeOpacity={0.9}
      />

      {/* Cross Members */}
      {crossMemberXs.map((xPos, idx) => (
        <HologramMesh
          key={`cross-${xPos}`}
          name={`ChassisCrossMember_${idx}`}
          geometry={geometries.crossMemberGeo}
          position={[xPos, railCenterY, 0]}
          surfaceColor={HOLO_COLORS.blueDeep}
          edgeColor={HOLO_COLORS.cyan}
          baseOpacity={0.16}
          edgeOpacity={0.78}
        />
      ))}

      {/* Front Steering Axle + Suspension */}
      <group name="FrontAxleAssembly">
        <HologramMesh
          name="FrontAxleBeam"
          geometry={geometries.frontAxleBeamGeo}
          position={[dims.frontAxleX, dims.wheelRadius - 0.04, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.22}
          edgeOpacity={0.95}
        />
        {[-halfRailZ, halfRailZ].map((zPos, i) => (
          <group key={`front-susp-${i}`}>
            <HologramMesh
              name={`FrontLeafSpring_${i}`}
              geometry={geometries.leafSpringGeo}
              position={[dims.frontAxleX, dims.wheelRadius + 0.14, zPos]}
              surfaceColor={HOLO_COLORS.greenSoft}
              edgeColor={HOLO_COLORS.green}
              baseOpacity={0.14}
              edgeOpacity={0.85}
            />
            <HologramMesh
              name={`FrontShock_${i}`}
              geometry={geometries.shockGeo}
              position={[dims.frontAxleX - 0.16, dims.wheelRadius + 0.2, zPos]}
              rotation={[0, 0, 0.14]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.18}
              edgeOpacity={0.85}
            />
          </group>
        ))}
      </group>

      {/* Rear Drive Axle + Differential + Suspension */}
      <group name="RearAxleAssembly">
        <HologramMesh
          name="RearAxleHousing"
          geometry={geometries.rearAxleTubeGeo}
          position={[dims.rearAxleX, dims.wheelRadius, 0]}
          surfaceColor={HOLO_COLORS.blue}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.22}
          edgeOpacity={0.95}
        />
        <HologramMesh
          name="RearDifferential"
          geometry={geometries.diffHousingGeo}
          position={[dims.rearAxleX, dims.wheelRadius, 0]}
          surfaceColor={HOLO_COLORS.greenSoft}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.2}
          edgeOpacity={0.92}
        />
        {[-halfRailZ, halfRailZ].map((zPos, i) => (
          <group key={`rear-susp-${i}`}>
            <HologramMesh
              name={`RearLeafSpring_${i}`}
              geometry={geometries.leafSpringGeo}
              position={[dims.rearAxleX, dims.wheelRadius + 0.18, zPos]}
              surfaceColor={HOLO_COLORS.greenSoft}
              edgeColor={HOLO_COLORS.green}
              baseOpacity={0.15}
              edgeOpacity={0.88}
            />
            <HologramMesh
              name={`RearShock_${i}`}
              geometry={geometries.shockGeo}
              position={[dims.rearAxleX + 0.22, dims.wheelRadius + 0.22, zPos]}
              rotation={[0, 0, -0.18]}
              surfaceColor={HOLO_COLORS.blue}
              edgeColor={HOLO_COLORS.cyan}
              baseOpacity={0.18}
              edgeOpacity={0.85}
            />
          </group>
        ))}
      </group>

      {/* Transmission & Propeller Drive Shaft */}
      <group name="DrivetrainAssembly">
        <HologramMesh
          name="GearboxHousing"
          geometry={geometries.gearboxGeo}
          position={[1.38, 0.76, 0]}
          surfaceColor={HOLO_COLORS.greenSoft}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.16}
          edgeOpacity={0.85}
        />
        <HologramMesh
          name="DriveShaft"
          geometry={geometries.propShaftGeo}
          position={[(0.85 + dims.rearAxleX) / 2, 0.59, 0]}
          rotation={[0, 0, 0.055]}
          surfaceColor={HOLO_COLORS.cyan}
          edgeColor={HOLO_COLORS.cyanBright}
          baseOpacity={0.2}
          edgeOpacity={0.92}
        />
        <HologramMesh
          name="FrontUJoint"
          geometry={geometries.uJointGeo}
          position={[0.88, 0.68, 0]}
          surfaceColor={HOLO_COLORS.green}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.25}
          edgeOpacity={0.95}
        />
        <HologramMesh
          name="RearUJoint"
          geometry={geometries.uJointGeo}
          position={[dims.rearAxleX + 0.24, dims.wheelRadius + 0.02, 0]}
          surfaceColor={HOLO_COLORS.green}
          edgeColor={HOLO_COLORS.green}
          baseOpacity={0.25}
          edgeOpacity={0.95}
        />
      </group>
    </group>
  );
}
