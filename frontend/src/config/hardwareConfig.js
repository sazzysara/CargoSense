/**
 * Centralized Hardware Component Configuration
 *
 * Positions are defined in vehicle meters relative to the approximate truck model:
 *   +X = Forward, +Y = Up (0 = ground), +Z = Right side
 *
 * IMPORTANT: All mounting coordinates below are marked `provisional: true`
 * until physically measured and verified on the actual Ashok Leyland truck.
 */

export const HARDWARE_CATEGORIES = {
  controller: {
    label: 'Controller / Compute',
    color: '#00ff9d',
    badgeClass: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/10',
  },
  load_sensor: {
    label: 'Load / Axle Sensor',
    color: '#00e5ff',
    badgeClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10',
  },
  navigation: {
    label: 'GPS / Positioning',
    color: '#38bdf8',
    badgeClass: 'text-sky-300 border-sky-400/40 bg-sky-500/10',
  },
  power: {
    label: 'Power / Battery',
    color: '#fbbf24',
    badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
  },
  comms: {
    label: 'Telemetry / Comms',
    color: '#a78bfa',
    badgeClass: 'text-violet-300 border-violet-400/40 bg-violet-500/10',
  },
};

export const INITIAL_HARDWARE_COMPONENTS = [
  {
    id: 'esp32_main',
    name: 'ESP32 Main Controller',
    category: 'controller',
    position: [1.62, 1.92, 0.92],
    dimensions: [0.18, 0.24, 0.08],
    mountZone: 'Cabin B-Pillar / Rear Bulkhead (Internal)',
    provisional: true,
    telemetryKey: 'controllerStatus',
    description:
      'Primary microcontroller aggregating axle load cell signals, battery voltage, and telemetry transmission.',
  },
  {
    id: 'load_front',
    name: 'Front Axle Load Sensor',
    category: 'load_sensor',
    position: [2.15, 0.72, 0.0],
    dimensions: [0.22, 0.12, 0.95],
    mountZone: 'Front Axle Suspension / Beam Mount',
    provisional: true,
    telemetryKey: 'frontAxleWeight',
    unit: 'kg',
    description:
      'Measures vertical load transfer on the front steering axle assembly.',
  },
  {
    id: 'load_rear',
    name: 'Rear Axle Load Sensor',
    category: 'load_sensor',
    position: [-2.20, 0.74, 0.0],
    dimensions: [0.26, 0.14, 1.05],
    mountZone: 'Rear Drive Axle Suspension Mount',
    provisional: true,
    telemetryKey: 'rearAxleWeight',
    unit: 'kg',
    description:
      'Measures vertical load transfer on the rear drive axle assembly.',
  },
  {
    id: 'gps_module',
    name: 'GPS / GNSS Receiver Module',
    category: 'navigation',
    position: [2.42, 3.04, 0.0],
    dimensions: [0.16, 0.07, 0.16],
    mountZone: 'Cabin Roof / Header Console',
    provisional: true,
    telemetryKey: 'gpsStatus',
    description:
      'Provides vehicle geolocation, heading, and UTC time synchronization.',
  },
  {
    id: 'battery_pack',
    name: 'Vehicle Battery & Voltage Monitor',
    category: 'power',
    position: [0.42, 0.78, -0.78],
    dimensions: [0.54, 0.30, 0.34],
    mountZone: 'Left Chassis Rail Battery Carrier',
    provisional: true,
    telemetryKey: 'batteryVoltage',
    unit: 'V',
    description:
      'Primary vehicle battery bank monitored for bus voltage stability.',
  },
  {
    id: 'comms_gateway',
    name: 'Wi-Fi / Cellular Telemetry Gateway',
    category: 'comms',
    position: [1.72, 2.72, -0.58],
    dimensions: [0.22, 0.12, 0.12],
    mountZone: 'Upper Cabin Rear Telemetry Bay',
    provisional: true,
    telemetryKey: 'controllerStatus',
    description:
      'Streams normalized JSON sensor frames over HTTP or WebSocket to the Digital Twin backend/UI.',
  },
];
