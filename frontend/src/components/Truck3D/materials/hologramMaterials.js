import * as THREE from 'three';
import { RENDER_MODES } from '../../../config/truckConfig';

export const HOLO_COLORS = {
  cyan: '#00e5ff',
  cyanBright: '#67f3ff',
  blue: '#1e90ff',
  blueDeep: '#0b4f8a',
  green: '#00ff9d',
  greenSoft: '#34d399',
  amber: '#ffb020',
  red: '#ff3b5c',
};

/**
 * Resolves surface + edge visibility/opacity cleanly for all three render modes.
 */
export function resolveHoloAppearance({
  renderMode,
  showWireframe,
  baseOpacity = 0.12,
  edgeOpacity = 0.85,
  surfaceColor = HOLO_COLORS.blue,
  edgeColor = HOLO_COLORS.cyan,
  emissiveIntensity = 0.45,
}) {
  const isWireOnly = renderMode === RENDER_MODES.WIREFRAME;
  const isTransparentOnly = renderMode === RENDER_MODES.TRANSPARENT;

  const showSurface = !isWireOnly;
  const showEdges = isWireOnly
    ? true
    : isTransparentOnly
      ? false
      : showWireframe;

  return {
    showSurface,
    showEdges,
    isWireframeSurface: isWireOnly && showWireframe,
    surfaceOpacity: isTransparentOnly ? Math.min(0.32, baseOpacity * 2.1) : baseOpacity,
    edgeOpacity: isWireOnly ? 0.95 : edgeOpacity,
    surfaceColor,
    edgeColor,
    emissiveIntensity: isTransparentOnly ? emissiveIntensity * 1.3 : emissiveIntensity,
  };
}

export function createEdgesGeo(geometry, thresholdAngle = 18) {
  return new THREE.EdgesGeometry(geometry, thresholdAngle);
}
