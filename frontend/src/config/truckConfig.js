/**
 * Centralized Digital Twin Configuration
 *
 * Coordinate System (Right-handed, 1 Three.js unit = 1 meter):
 *   +X : Forward (toward front bumper / grille)
 *   -X : Rear (toward cargo tail)
 *   +Y : Upward (Y = 0 is the road/ground plane)
 *   +Z : Right side (when facing +X)
 *   -Z : Left side (when facing +X)
 *
 * NOTE ON ACCURACY:
 * Specific Ashok Leyland model dimensions and OEM axle ratings were not provided.
 * All dimensions below represent a configurable approximate medium/heavy-duty
 * cab-over cargo truck profile inspired by the reference visualization.
 */

export const VEHICLE_PROFILE = {
  brand: 'ASHOK LEYLAND',
  modelLabel: 'Cargo Truck (Configurable Approximation)',
  isApproximate: true,
  approximationNote:
    'Approximate cab-over cargo proportions in meters. Update dimensions and axle limits in truckConfig.js once verified against your target vehicle spec sheet.',
  units: 'm',

  // Approximate overall geometry in meters (configurable)
  dimensions: {
    overallLength: 7.45,
    overallWidth: 2.38,
    overallHeight: 3.35,
    wheelbase: 4.35,

    // Axle X positions (centered around X = 0 mid-chassis)
    frontAxleX: 2.15,
    rearAxleX: -2.20,
    rearAxleTrackWidth: 2.02,
    frontAxleTrackWidth: 2.06,

    // Wheel dimensions
    wheelRadius: 0.49,
    tireWidth: 0.29,
    rimRadius: 0.28,

    // Chassis rails
    chassisRailHeight: 0.24,
    chassisRailWidth: 0.085,
    chassisRailSpacing: 0.86, // center-to-center across Z
    chassisTopY: 0.92,
    chassisFrontX: 3.45,
    chassisRearX: -3.65,

    // Cabin (cab-over-engine inspired by reference hologram)
    cabinLength: 2.15,
    cabinFrontX: 3.50,
    cabinRearX: 1.35,
    cabinWidth: 2.32,
    cabinFloorY: 1.05,
    cabinRoofY: 2.98,
    roofDeflectorPeakY: 3.32,

    // Cargo Body
    cargoFrontX: 1.15,
    cargoRearX: -3.62,
    cargoWidth: 2.36,
    cargoFloorY: 1.04,
    cargoWallHeight: 1.85,
  },

  // Verified OEM limits must be explicitly entered before overload alerts trigger
  verifiedLimits: {
    configured: false,
    maxGrossWeightKg: null,
    maxFrontAxleKg: null,
    maxRearAxleKg: null,
  },
};

export const CAMERA_PRESETS = {
  iso: {
    label: 'Reset / 3/4 Iso',
    position: [6.8, 3.6, 6.4],
    target: [0.2, 1.55, 0],
  },
  front: {
    label: 'Front View',
    position: [8.4, 2.0, 0.01],
    target: [0.4, 1.65, 0],
  },
  side: {
    label: 'Side View',
    position: [0.0, 1.9, 8.8],
    target: [0.0, 1.55, 0],
  },
  top: {
    label: 'Top View',
    position: [0.0, 10.2, 0.01],
    target: [0.0, 1.3, 0],
  },
};

export const RENDER_MODES = {
  HOLOGRAPHIC: 'holographic',
  WIREFRAME: 'wireframe',
  TRANSPARENT: 'transparent',
};

export const DEFAULT_DEVICE_CONFIG = {
  // ESP32 Load Cell HTTP Endpoint: http://10.195.254.89/data
  deviceHost: '10.195.254.89',
  devicePort: 80,
  devicePath: '/data',
  deviceProtocol: 'http', // 'http' | 'ws'
  backendUrl: 'http://localhost:5000',
  backendWsUrl: 'ws://localhost:5000/ws',
  pollingIntervalMs: 1000,
  mode: 'backend', // 'backend' | 'direct' | 'mock'
};
