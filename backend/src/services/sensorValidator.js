function parseNonNegativeNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n) && n >= 0) return n;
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

export function validateAndNormalizeTelemetry(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const err = new Error('Sensor payload must be a JSON object.');
    err.statusCode = 400;
    throw err;
  }

  const frontAxleWeight = parseNonNegativeNumber(
    payload.frontAxleWeight ?? payload.front_axle_weight ?? payload.frontLoad
  );
  const rearAxleWeight = parseNonNegativeNumber(
    payload.rearAxleWeight ?? payload.rear_axle_weight ?? payload.rearLoad
  );
  let totalWeight = parseNonNegativeNumber(
    payload.totalWeight ?? payload.total_weight ?? payload.grossWeight
  );

  if (totalWeight === null && frontAxleWeight !== null && rearAxleWeight !== null) {
    totalWeight = Number((frontAxleWeight + rearAxleWeight).toFixed(2));
  }

  const batteryVoltage = parseNonNegativeNumber(
    payload.batteryVoltage ?? payload.battery_voltage ?? payload.vbat
  );
  const gpsStatus = parseStatus(payload.gpsStatus ?? payload.gps_status ?? payload.gps);
  const controllerStatus = parseStatus(
    payload.controllerStatus ?? payload.controller_status ?? payload.status
  );

  const hasAnyValidField =
    totalWeight !== null ||
    frontAxleWeight !== null ||
    rearAxleWeight !== null ||
    batteryVoltage !== null ||
    gpsStatus !== null ||
    controllerStatus !== null;

  if (!hasAnyValidField) {
    const err = new Error('Payload contained no recognized valid sensor fields.');
    err.statusCode = 400;
    throw err;
  }

  const rawTs = payload.timestamp ?? payload.ts;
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
  };
}
