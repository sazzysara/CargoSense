/**
 * Pure telemetry & weight calculation helpers.
 * Strictly returns null / 'N/A' when measurements are absent.
 */

export function isValidNumber(val) {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

export function formatMetric(val, unit = '', decimals = null) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'N/A';
  let formatted;
  if (decimals !== null && decimals !== undefined) {
    formatted = decimals > 0
      ? val.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      : Math.round(val).toLocaleString();
  } else {
    formatted = Number.isInteger(val)
      ? val.toLocaleString()
      : val.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  }
  return unit ? `${formatted} ${unit}` : formatted;
}

export function computeWeightDistribution(telemetry, limits) {
  const front = isValidNumber(telemetry?.frontAxleWeight)
    ? telemetry.frontAxleWeight
    : null;
  const rear = isValidNumber(telemetry?.rearAxleWeight)
    ? telemetry.rearAxleWeight
    : null;
  const rawTotal = isValidNumber(telemetry?.totalWeight)
    ? telemetry.totalWeight
    : null;

  // Derive sum of axles only if both axles are present, otherwise rely on rawTotal
  const axleSum = front != null && rear != null ? front + rear : null;
  const total = rawTotal ?? axleSum;

  const frontPct =
    front != null && total != null && total > 0
      ? Number(((front / total) * 100).toFixed(1))
      : null;

  const rearPct =
    rear != null && total != null && total > 0
      ? Number(((rear / total) * 100).toFixed(1))
      : null;

  let overloadStatus = 'unconfigured'; // 'unconfigured' | 'nominal' | 'warning' | 'overload'
  const overloadReasons = [];

  if (limits?.configured) {
    overloadStatus = 'nominal';
    if (
      isValidNumber(limits.maxGrossWeightKg) &&
      total != null &&
      total > limits.maxGrossWeightKg
    ) {
      overloadStatus = 'overload';
      overloadReasons.push(
        `Gross weight (${Math.round(total)} kg) exceeds limit (${limits.maxGrossWeightKg} kg)`
      );
    }
    if (
      isValidNumber(limits.maxFrontAxleKg) &&
      front != null &&
      front > limits.maxFrontAxleKg
    ) {
      overloadStatus = 'overload';
      overloadReasons.push(
        `Front axle (${Math.round(front)} kg) exceeds limit (${limits.maxFrontAxleKg} kg)`
      );
    }
    if (
      isValidNumber(limits.maxRearAxleKg) &&
      rear != null &&
      rear > limits.maxRearAxleKg
    ) {
      overloadStatus = 'overload';
      overloadReasons.push(
        `Rear axle (${Math.round(rear)} kg) exceeds limit (${limits.maxRearAxleKg} kg)`
      );
    }
  }

  return {
    total,
    front,
    rear,
    frontPct,
    rearPct,
    hasAxleData: front != null || rear != null,
    overloadStatus,
    overloadReasons,
  };
}
