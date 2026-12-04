import { buildLoadCellsFromWeights } from '../simulation/engine.js';

function parseNonNegativeNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, val);
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return Math.max(0, n);
  }
  return null;
}

function parseStatus(val) {
  if (typeof val === 'string' && val.trim().length > 0) {
    return val.trim().slice(0, 32);
  }
  if (typeof val === 'boolean') return val ? 'connected' : 'offline';
  return null;
}

function pickNumber(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      const parsed = parseNonNegativeNumber(obj[key]);
      if (parsed !== null) return parsed;
    }
  }
  return null;
}

function extractCornerFromArray(loadCells, targetId, targetLabel) {
  if (!Array.isArray(loadCells)) return null;
  const match = loadCells.find((c) => {
    if (!c || typeof c !== 'object') return false;
    const key = String(c.id || c.position || c.code || c.label || '').toLowerCase();
    return key === targetId || key === targetLabel;
  });
  return match ? parseNonNegativeNumber(match.weight ?? match.value ?? match.kg) : null;
}

export function parseEsp32TextPayload(rawText) {
  const text = String(rawText || '');
  const extract = (pattern) => {
    const m = text.match(pattern);
    return m ? Math.max(0, Number(m[1])) : null;
  };

  const frontLeft = extract(/(?:front[\s_-]*left|fl)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);
  const frontRight = extract(/(?:front[\s_-]*right|fr)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);
  const rearLeft = extract(/(?:rear[\s_-]*left|rl)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);
  const rearRight = extract(/(?:rear[\s_-]*right|rr)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);

  if (frontLeft === null && frontRight === null && rearLeft === null && rearRight === null) {
    return null;
  }

  return {
    frontLeft,
    frontRight,
    rearLeft,
    rearRight,
    controllerStatus: 'online',
    timestamp: new Date().toISOString(),
  };
}

export function validateAndNormalizeTelemetry(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const err = new Error('Sensor payload must be a JSON object.');
    err.statusCode = 400;
    throw err;
  }

  const root =
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
      ? payload.data
      : payload;

  const nested =
    (root.weights && typeof root.weights === 'object' && root.weights) ||
    (root.sensors && typeof root.sensors === 'object' && root.sensors) ||
    (root.load && typeof root.load === 'object' && root.load) ||
    null;

  const cellsArr = Array.isArray(root.loadCells)
    ? root.loadCells
    : Array.isArray(root.load_cells)
      ? root.load_cells
      : null;

  const frontLeft =
    pickNumber(root, ['frontLeft', 'front_left', 'fl', 'FL', 'frontLeftWeight', 'front_left_weight', 'front_left_kg', 'loadCell1', 'lc1', 'cell1', 'sensor1', 'ch1']) ??
    pickNumber(nested, ['frontLeft', 'front_left', 'fl', 'FL']) ??
    extractCornerFromArray(cellsArr, 'fl', 'front left');

  const frontRight =
    pickNumber(root, ['frontRight', 'front_right', 'fr', 'FR', 'frontRightWeight', 'front_right_weight', 'front_right_kg', 'loadCell2', 'lc2', 'cell2', 'sensor2', 'ch2']) ??
    pickNumber(nested, ['frontRight', 'front_right', 'fr', 'FR']) ??
    extractCornerFromArray(cellsArr, 'fr', 'front right');

  const rearLeft =
    pickNumber(root, ['rearLeft', 'rear_left', 'rl', 'RL', 'rearLeftWeight', 'rear_left_weight', 'rear_left_kg', 'loadCell3', 'lc3', 'cell3', 'sensor3', 'ch3']) ??
    pickNumber(nested, ['rearLeft', 'rear_left', 'rl', 'RL']) ??
    extractCornerFromArray(cellsArr, 'rl', 'rear left');

  const rearRight =
    pickNumber(root, ['rearRight', 'rear_right', 'rr', 'RR', 'rearRightWeight', 'rear_right_weight', 'rear_right_kg', 'loadCell4', 'lc4', 'cell4', 'sensor4', 'ch4']) ??
    pickNumber(nested, ['rearRight', 'rear_right', 'rr', 'RR']) ??
    extractCornerFromArray(cellsArr, 'rr', 'rear right');

  let frontAxleWeight = pickNumber(root, [
    'frontAxleWeight',
    'front_axle_weight',
    'frontAxle',
    'frontLoad',
    'front_load',
  ]);
  if (frontAxleWeight === null && (frontLeft !== null || frontRight !== null)) {
    frontAxleWeight = Number(((frontLeft ?? 0) + (frontRight ?? 0)).toFixed(2));
  }

  let rearAxleWeight = pickNumber(root, [
    'rearAxleWeight',
    'rear_axle_weight',
    'rearAxle',
    'rearLoad',
    'rear_load',
  ]);
  if (rearAxleWeight === null && (rearLeft !== null || rearRight !== null)) {
    rearAxleWeight = Number(((rearLeft ?? 0) + (rearRight ?? 0)).toFixed(2));
  }

  let totalWeight = pickNumber(root, [
    'totalWeight',
    'total_weight',
    'grossWeight',
    'gross_weight',
    'weight',
  ]);

  if (totalWeight === null && (frontAxleWeight !== null || rearAxleWeight !== null)) {
    totalWeight = Number(((frontAxleWeight ?? 0) + (rearAxleWeight ?? 0)).toFixed(2));
  }

  const batteryVoltage = pickNumber(root, [
    'batteryVoltage',
    'battery_voltage',
    'vbat',
    'voltage',
    'battery',
  ]);
  const gpsStatus = parseStatus(root.gpsStatus ?? root.gps_status ?? root.gps);
  const controllerStatus = parseStatus(
    root.controllerStatus ?? root.controller_status ?? root.esp32Status ?? root.deviceStatus ?? root.status
  );

  const hasAnyValidField =
    totalWeight !== null ||
    frontAxleWeight !== null ||
    rearAxleWeight !== null ||
    frontLeft !== null ||
    frontRight !== null ||
    rearLeft !== null ||
    rearRight !== null ||
    batteryVoltage !== null ||
    gpsStatus !== null ||
    controllerStatus !== null;

  if (!hasAnyValidField) {
    const err = new Error('Payload contained no recognized valid sensor fields.');
    err.statusCode = 400;
    throw err;
  }

  const rawTs = root.timestamp ?? root.ts ?? root.time;
  const parsedDate = rawTs ? new Date(rawTs) : new Date();
  const timestamp = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString()
    : parsedDate.toISOString();

  const hasCorners =
    frontLeft !== null || frontRight !== null || rearLeft !== null || rearRight !== null;
  const loadCells = hasCorners
    ? buildLoadCellsFromWeights([frontLeft ?? 0, frontRight ?? 0, rearLeft ?? 0, rearRight ?? 0])
    : null;

  return {
    frontLeft,
    frontRight,
    rearLeft,
    rearRight,
    fl: frontLeft,
    fr: frontRight,
    rl: rearLeft,
    rr: rearRight,
    totalWeight,
    frontAxleWeight,
    rearAxleWeight,
    loadCells,
    batteryVoltage,
    gpsStatus,
    controllerStatus,
    timestamp,
  };
}
