import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useTwinStore } from '../../../store/useTwinStore';
import {
  HOLO_COLORS,
  resolveHoloAppearance,
} from '../materials/hologramMaterials';

/**
 * Reusable holographic mesh component.
 * Renders a translucent surface mesh paired with crisp EdgesGeometry outlines.
 * Disposes derived EdgesGeometry cleanly on unmount/geometry changes.
 */
export default function HologramMesh({
  geometry,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  surfaceColor = HOLO_COLORS.blue,
  edgeColor = HOLO_COLORS.cyan,
  baseOpacity = 0.12,
  edgeOpacity = 0.82,
  emissiveIntensity = 0.55,
  edgeThreshold = 18,
  forceEdges = false,
  name,
}) {
  const renderMode = useTwinStore((s) => s.renderMode);
  const showWireframe = useTwinStore((s) => s.showWireframe);

  const edgesGeometry = useMemo(
    () => new THREE.EdgesGeometry(geometry, edgeThreshold),
    [geometry, edgeThreshold]
  );

  useEffect(() => {
    return () => {
      edgesGeometry.dispose();
    };
  }, [edgesGeometry]);

  const appearance = resolveHoloAppearance({
    renderMode,
    showWireframe,
    baseOpacity,
    edgeOpacity,
    surfaceColor,
    edgeColor,
    emissiveIntensity,
  });

  const renderEdges = forceEdges || appearance.showEdges;

  return (
    <group name={name} position={position} rotation={rotation} scale={scale}>
      {appearance.showSurface && (
        <mesh geometry={geometry}>
          <meshStandardMaterial
            color={appearance.surfaceColor}
            emissive={appearance.surfaceColor}
            emissiveIntensity={appearance.emissiveIntensity}
            transparent
            opacity={appearance.surfaceOpacity}
            roughness={0.25}
            metalness={0.1}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {!appearance.showSurface && showWireframe && (
        <mesh geometry={geometry}>
          <meshBasicMaterial
            color={appearance.edgeColor}
            wireframe
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      )}

      {renderEdges && (
        <lineSegments geometry={edgesGeometry}>
          <lineBasicMaterial
            color={appearance.edgeColor}
            transparent
            opacity={appearance.edgeOpacity}
            toneMapped={false}
          />
        </lineSegments>
      )}
    </group>
  );
}
