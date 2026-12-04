/**
 * Module 07: Sensor Data Adapter & Validator
 *
 * Normalizes heterogeneous JSON payloads from ESP32 (`http://10.195.254.89/data`)
 * or the Digital Twin backend into a canonical structure.
 * Maps ESP32 `cells` array strictly by `cell.id`:
 *   id: 1 -> Front-Left
 *   id: 2 -> Front-Right
 *   id: 3 -> Back-Left
 *   id: 4 -> Back-Right
 */

const FIELD_ALIASES = {
  frontLeft: ['frontLeft', 'front_left', 'fl', 'FL', 'frontLeftWeight', 'front_left_weight', 'front_left_kg', 'loadCell1', 'lc1', 'cell1', 'sensor1', 'ch1'],
  frontRight: ['frontRight', 'front_right', 'fr', 'FR', 'frontRightWeight', 'front_right_weight', 'front_right_kg', 'loadCell2', 'lc2', 'cell2', 'sensor2', 'ch2'],
  rearLeft: ['rearLeft', 'rear_left', 'backLeft', 'back_left', 'rl', 'bl', 'RL', 'rearLeftWeight', 'rear_left_weight', 'rear_left_kg', 'loadCell3', 'lc3', 'cell3', 'sensor3', 'ch3'],
  rearRight: ['rearRight', 'rear_right', 'backRight', 'back_right', 'rr', 'br', 'RR', 'rearRightWeight', 'rear_right_weight', 'rear_right_kg', 'loadCell4', 'lc4', 'cell4', 'sensor4', 'ch4'],
  totalWeight: ['total_kg', 'totalWeight', 'total_weight', 'grossWeight', 'gross_weight', 'weight'],
  frontAxleWeight: ['frontAxleWeight', 'front_axle_weight', 'frontAxle', 'frontLoad', 'front_load'],
  rearAxleWeight: ['rearAxleWeight', 'rear_axle_weight', 'rearAxle', 'rearLoad', 'rear_load'],
  batteryVoltage: ['batteryVoltage', 'battery_voltage', 'voltage', 'vbat', 'battery'],
};

const STATUS_ALIASES = {
  gpsStatus: ['gpsStatus', 'gps_status', 'gps'],
  controllerStatus: ['controllerStatus', 'controller_status', 'esp32Status', 'deviceStatus'],
};

function pickFirst(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }
  return null;
}

function toValidNonNegativeNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.round(value * 1000) / 1000);
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.max(0, Math.round(parsed * 1000) / 1000);
  }
  return null;
}

function toValidStatusString(value) {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim().slice(0, 32);
  }
  if (typeof value === 'boolean') {
    return value ? 'connected' : 'offline';
  }
  return null;
}

function mapEsp32CellsById(cellsArray) {
  if (!Array.isArray(cellsArray)) return null;
  const byId = {};
  for (const cell of cellsArray) {
    if (!cell || typeof cell !== 'object') continue;
    const numericId = Number(cell.id);
    if ([1, 2, 3, 4].includes(numericId)) {
      const kg = toValidNonNegativeNumber(cell.kg ?? cell.weight ?? cell.value);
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

function pickCornerFromArray(loadCells, id) {
  if (!Array.isArray(loadCells)) return null;
  const hit = loadCells.find((c) => c && String(c.id || c.position || '').toLowerCase() === id);
  return hit ? toValidNonNegativeNumber(hit.weight ?? hit.value ?? hit.kg) : null;
}

export function normalizeTelemetryPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Telemetry payload must be a JSON object.');
  }

  const root =
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
      ? payload.data
      : payload;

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
    toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.frontLeft)) ??
    toValidNonNegativeNumber(pickFirst(nested || {}, FIELD_ALIASES.frontLeft)) ??
    pickCornerFromArray(cellsArr, 'fl');
  const frontRight =
    (esp32CellsById?.[2] ? esp32CellsById[2].kg : null) ??
    toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.frontRight)) ??
    toValidNonNegativeNumber(pickFirst(nested || {}, FIELD_ALIASES.frontRight)) ??
    pickCornerFromArray(cellsArr, 'fr');
  const rearLeft =
    (esp32CellsById?.[3] ? esp32CellsById[3].kg : null) ??
    toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.rearLeft)) ??
    toValidNonNegativeNumber(pickFirst(nested || {}, FIELD_ALIASES.rearLeft)) ??
    pickCornerFromArray(cellsArr, 'rl');
  const rearRight =
    (esp32CellsById?.[4] ? esp32CellsById[4].kg : null) ??
    toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.rearRight)) ??
    toValidNonNegativeNumber(pickFirst(nested || {}, FIELD_ALIASES.rearRight)) ??
    pickCornerFromArray(cellsArr, 'rr');

  let frontAxleWeight = toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.frontAxleWeight));
  if (frontAxleWeight === null && (frontLeft !== null || frontRight !== null)) {
    frontAxleWeight = Number(((frontLeft ?? 0) + (frontRight ?? 0)).toFixed(3));
  }

  let rearAxleWeight = toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.rearAxleWeight));
  if (rearAxleWeight === null && (rearLeft !== null || rearRight !== null)) {
    rearAxleWeight = Number(((rearLeft ?? 0) + (rearRight ?? 0)).toFixed(3));
  }

  let totalWeight = toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.totalWeight));
  if (totalWeight === null && (frontAxleWeight !== null || rearAxleWeight !== null)) {
    totalWeight = Number(((frontAxleWeight ?? 0) + (rearAxleWeight ?? 0)).toFixed(3));
  }

  const batteryVoltage = toValidNonNegativeNumber(pickFirst(root, FIELD_ALIASES.batteryVoltage));
  const gpsStatus = toValidStatusString(pickFirst(root, STATUS_ALIASES.gpsStatus));
  const controllerStatus =
    toValidStatusString(pickFirst(root, STATUS_ALIASES.controllerStatus)) ??
    (root.status === 'ok' ? 'online' : toValidStatusString(root.status));

  const rawTs = root.timestamp ?? root.ts ?? root.time;
  const parsedDate = rawTs ? new Date(rawTs) : new Date();
  const timestamp = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString()
    : parsedDate.toISOString();

  const cellStatus =
    root.cellStatus ||
    (esp32CellsById
      ? {
          1: esp32CellsById[1] ?? { id: 1, ok: false, kg: frontLeft ?? 0, stable: false },
          2: esp32CellsById[2] ?? { id: 2, ok: false, kg: frontRight ?? 0, stable: false },
          3: esp32CellsById[3] ?? { id: 3, ok: false, kg: rearLeft ?? 0, stable: false },
          4: esp32CellsById[4] ?? { id: 4, ok: false, kg: rearRight ?? 0, stable: false },
        }
      : null);

  return {
    status: root.status || 'ok',
    device: root.device || 'esp32-loadcell',
    unit: root.unit || 'kg',
    cells: esp32CellsById ? [1, 2, 3, 4].map((id) => cellStatus[id]) : root.cells,
    cellStatus,
    frontLeft,
    frontRight,
    rearLeft,
    rearRight,
    total_kg: totalWeight,
    totalWeight,
    frontAxleWeight,
    rearAxleWeight,
    batteryVoltage,
    gpsStatus,
    controllerStatus,
    timestamp,
    raw: root,
  };
}

export function generateSimulatedSample(step = 0) {
  const wave = Math.sin(step * 0.45);
  const sway = Math.cos(step * 0.35);
  const frontLeft = Math.round(1620 + wave * 95 + sway * 55);
  const frontRight = Math.round(1530 + wave * 35 - sway * 65);
  const rearLeft = Math.round(2680 - wave * 80 + sway * 90);
  const rearRight = Math.round(2570 - wave * 60 - sway * 70);
  const frontAxleWeight = frontLeft + frontRight;
  const rearAxleWeight = rearLeft + rearRight;
  const totalWeight = frontAxleWeight + rearAxleWeight;
  const batteryVoltage = Number((12.42 + Math.sin(step * 0.25) * 0.14).toFixed(2));

  return normalizeTelemetryPayload({
    frontLeft,
    frontRight,
    rearLeft,
    rearRight,
    totalWeight,
    frontAxleWeight,
    rearAxleWeight,
    batteryVoltage,
    gpsStatus: 'connected',
    controllerStatus: 'online',
    timestamp: new Date().toISOString(),
  });
}
