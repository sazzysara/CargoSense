import { buildLoadCellsFromWeights } from '../simulation/engine.js';

function parseNonNegativeNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.max(0, Math.round(val * 1000) / 1000);
  }
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return Math.max(0, Math.round(n * 1000) / 1000);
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

/**
 * Maps ESP32 `cells` array strictly by `cell.id`:
 *   id: 1 -> Front-Left
 *   id: 2 -> Front-Right
 *   id: 3 -> Back-Left
 *   id: 4 -> Back-Right
 */
function mapEsp32CellsById(cellsArray) {
  if (!Array.isArray(cellsArray)) return null;

  const byId = {};
  for (const cell of cellsArray) {
    if (!cell || typeof cell !== 'object') continue;
    const numericId = Number(cell.id);
    if ([1, 2, 3, 4].includes(numericId)) {
      const kg = parseNonNegativeNumber(cell.kg ?? cell.weight ?? cell.value);
      byId[numericId] = {
        id: numericId,
        ok: typeof cell.ok === 'boolean' ? cell.ok : kg !== null,
        kg: kg ?? 0,
        stable: Boolean(cell.stable),
      };
    }
  }

  return Object.keys(byId).length > 0 ? byId : null;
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
  const rearLeft = extract(/(?:rear[\s_-]*left|back[\s_-]*left|rl|bl)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);
  const rearRight = extract(/(?:rear[\s_-]*right|back[\s_-]*right|rr|br)\s*[:=]\s*(-?[0-9]+(?:\.[0-9]+)?)/i);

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

  // Primary ESP32 format: { status, device, unit, cells: [{ id: 1..4, ok, kg, stable }], total_kg }
  const esp32CellsById = mapEsp32CellsById(root.cells);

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
    (esp32CellsById?.[1] ? esp32CellsById[1].kg : null) ??
    pickNumber(root, ['frontLeft', 'front_left', 'fl', 'FL', 'frontLeftWeight', 'front_left_weight', 'front_left_kg', 'loadCell1', 'lc1', 'cell1', 'sensor1', 'ch1']) ??
    pickNumber(nested, ['frontLeft', 'front_left', 'fl', 'FL']) ??
    extractCornerFromArray(cellsArr, 'fl', 'front left');

  const frontRight =
    (esp32CellsById?.[2] ? esp32CellsById[2].kg : null) ??
    pickNumber(root, ['frontRight', 'front_right', 'fr', 'FR', 'frontRightWeight', 'front_right_weight', 'front_right_kg', 'loadCell2', 'lc2', 'cell2', 'sensor2', 'ch2']) ??
    pickNumber(nested, ['frontRight', 'front_right', 'fr', 'FR']) ??
    extractCornerFromArray(cellsArr, 'fr', 'front right');

  const rearLeft =
    (esp32CellsById?.[3] ? esp32CellsById[3].kg : null) ??
    pickNumber(root, ['rearLeft', 'rear_left', 'backLeft', 'back_left', 'rl', 'bl', 'RL', 'rearLeftWeight', 'rear_left_weight', 'rear_left_kg', 'loadCell3', 'lc3', 'cell3', 'sensor3', 'ch3']) ??
    pickNumber(nested, ['rearLeft', 'rear_left', 'backLeft', 'back_left', 'rl', 'RL']) ??
    extractCornerFromArray(cellsArr, 'rl', 'rear left');

  const rearRight =
    (esp32CellsById?.[4] ? esp32CellsById[4].kg : null) ??
    pickNumber(root, ['rearRight', 'rear_right', 'backRight', 'back_right', 'rr', 'br', 'RR', 'rearRightWeight', 'rear_right_weight', 'rear_right_kg', 'loadCell4', 'lc4', 'cell4', 'sensor4', 'ch4']) ??
    pickNumber(nested, ['rearRight', 'rear_right', 'backRight', 'back_right', 'rr', 'RR']) ??
    extractCornerFromArray(cellsArr, 'rr', 'rear right');

  let frontAxleWeight = pickNumber(root, [
    'frontAxleWeight',
    'front_axle_weight',
    'frontAxle',
    'frontLoad',
    'front_load',
  ]);
  if (frontAxleWeight === null && (frontLeft !== null || frontRight !== null)) {
    frontAxleWeight = Number(((frontLeft ?? 0) + (frontRight ?? 0)).toFixed(3));
  }

  let rearAxleWeight = pickNumber(root, [
    'rearAxleWeight',
    'rear_axle_weight',
    'rearAxle',
    'rearLoad',
    'rear_load',
  ]);
  if (rearAxleWeight === null && (rearLeft !== null || rearRight !== null)) {
    rearAxleWeight = Number(((rearLeft ?? 0) + (rearRight ?? 0)).toFixed(3));
  }

  let totalWeight = pickNumber(root, [
    'total_kg',
    'totalWeight',
    'total_weight',
    'grossWeight',
    'gross_weight',
    'weight',
  ]);

  if (totalWeight === null && (frontAxleWeight !== null || rearAxleWeight !== null)) {
    totalWeight = Number(((frontAxleWeight ?? 0) + (rearAxleWeight ?? 0)).toFixed(3));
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
    root.controllerStatus ??
      root.controller_status ??
      root.esp32Status ??
      root.deviceStatus ??
      (root.status === 'ok' ? 'online' : root.status)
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

  const cellsMeta = esp32CellsById
    ? {
        1: esp32CellsById[1] ?? { id: 1, ok: false, kg: frontLeft ?? 0, stable: false },
        2: esp32CellsById[2] ?? { id: 2, ok: false, kg: frontRight ?? 0, stable: false },
        3: esp32CellsById[3] ?? { id: 3, ok: false, kg: rearLeft ?? 0, stable: false },
        4: esp32CellsById[4] ?? { id: 4, ok: false, kg: rearRight ?? 0, stable: false },
      }
    : null;

  const hasCorners =
    frontLeft !== null || frontRight !== null || rearLeft !== null || rearRight !== null;
  const loadCells = hasCorners
    ? buildLoadCellsFromWeights(
        [frontLeft ?? 0, frontRight ?? 0, rearLeft ?? 0, rearRight ?? 0],
        12000,
        cellsMeta ? [cellsMeta[1], cellsMeta[2], cellsMeta[3], cellsMeta[4]] : []
      )
    : null;

  return {
    status: root.status || 'ok',
    device: root.device || 'esp32-loadcell',
    unit: root.unit || 'kg',
    cells: esp32CellsById ? [1, 2, 3, 4].map((id) => cellsMeta[id]) : undefined,
    cellStatus: cellsMeta,
    frontLeft,
    frontRight,
    rearLeft,
    rearRight,
    fl: frontLeft,
    fr: frontRight,
    rl: rearLeft,
    rr: rearRight,
    total_kg: totalWeight,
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
