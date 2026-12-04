/**
 * Module 07: Sensor Data Adapter & Validator
 *
 * Normalizes heterogeneous JSON payloads from ESP32/HTTP/WebSocket devices
 * or the Digital Twin backend into a canonical structure.
 * Missing or invalid fields remain `null` so the UI displays `N/A`.
 */

const FIELD_ALIASES = {
  totalWeight: ['totalWeight', 'total_weight', 'grossWeight', 'gross_weight', 'weight'],
  frontAxleWeight: ['frontAxleWeight', 'front_axle_weight', 'frontAxle', 'frontLoad', 'front_load'],
  rearAxleWeight: ['rearAxleWeight', 'rear_axle_weight', 'rearAxle', 'rearLoad', 'rear_load'],
  batteryVoltage: ['batteryVoltage', 'battery_voltage', 'voltage', 'vbat', 'battery'],
};

const STATUS_ALIASES = {
  gpsStatus: ['gpsStatus', 'gps_status', 'gps'],
  controllerStatus: ['controllerStatus', 'controller_status', 'esp32Status', 'deviceStatus', 'status'],
};

function pickFirst(obj, keys) {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }
  return null;
}

function toValidNonNegativeNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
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

export function normalizeTelemetryPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Telemetry payload must be a JSON object.');
  }

  // Unwrap nested { data: ... } envelope if present
  const root =
    payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
      ? payload.data
      : payload;

  const frontAxleWeight = toValidNonNegativeNumber(
    pickFirst(root, FIELD_ALIASES.frontAxleWeight)
  );
  const rearAxleWeight = toValidNonNegativeNumber(
    pickFirst(root, FIELD_ALIASES.rearAxleWeight)
  );
  let totalWeight = toValidNonNegativeNumber(
    pickFirst(root, FIELD_ALIASES.totalWeight)
  );

  // Only derive totalWeight from axles when both axle weights are validly present
  if (totalWeight === null && frontAxleWeight !== null && rearAxleWeight !== null) {
    totalWeight = Number((frontAxleWeight + rearAxleWeight).toFixed(2));
  }

  const batteryVoltage = toValidNonNegativeNumber(
    pickFirst(root, FIELD_ALIASES.batteryVoltage)
  );

  const gpsStatus = toValidStatusString(pickFirst(root, STATUS_ALIASES.gpsStatus));
  const controllerStatus = toValidStatusString(
    pickFirst(root, STATUS_ALIASES.controllerStatus)
  );

  const rawTs = root.timestamp ?? root.ts ?? root.time;
  const parsedDate = rawTs ? new Date(rawTs) : new Date();
  const timestamp = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString()
    : parsedDate.toISOString();

  return {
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

/**
 * Generates simulated telemetry frames ONLY for explicit Mock Mode testing.
 * Never presented as real sensor data.
 */
export function generateSimulatedSample(step = 0) {
  const wave = Math.sin(step * 0.45);
  const frontAxleWeight = Math.round(3150 + wave * 120);
  const rearAxleWeight = Math.round(5250 - wave * 140 + Math.cos(step * 0.3) * 90);
  const totalWeight = frontAxleWeight + rearAxleWeight;
  const batteryVoltage = Number((12.42 + Math.sin(step * 0.25) * 0.14).toFixed(2));

  return normalizeTelemetryPayload({
    totalWeight,
    frontAxleWeight,
    rearAxleWeight,
    batteryVoltage,
    gpsStatus: 'connected',
    controllerStatus: 'online',
    timestamp: new Date().toISOString(),
  });
}
