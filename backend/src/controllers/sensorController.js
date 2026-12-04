import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';
import { validateAndNormalizeTelemetry } from '../services/sensorValidator.js';
import { broadcastTelemetry } from '../websocket/wsServer.js';
import { devicePoller } from '../services/devicePoller.js';

export function getTwinHealth(_req, res) {
  res.json({
    status: 'ok',
    service: 'cargosense-digital-twin',
    storageMode: sensorStore.storageMode,
    mockMode: runtimeDeviceConfig.mockMode,
    lastPollerError: devicePoller.lastError,
    timestamp: new Date().toISOString(),
  });
}

export function getDeviceConfig(_req, res) {
  res.json({
    config: runtimeDeviceConfig,
    note: 'Default IP/port values are configurable placeholders.',
  });
}

export function updateDeviceConfig(req, res) {
  const {
    deviceHost,
    devicePort,
    deviceProtocol,
    devicePath,
    pollingIntervalMs,
    mockMode,
  } = req.body ?? {};

  if (typeof deviceHost === 'string' && deviceHost.trim()) {
    runtimeDeviceConfig.deviceHost = deviceHost.trim();
  }
  if (devicePort !== undefined) {
    const portNum = Number(devicePort);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      return res.status(400).json({ error: 'Invalid devicePort (1-65535).' });
    }
    runtimeDeviceConfig.devicePort = portNum;
  }
  if (deviceProtocol === 'http' || deviceProtocol === 'ws') {
    runtimeDeviceConfig.deviceProtocol = deviceProtocol;
  }
  if (typeof devicePath === 'string' && devicePath.startsWith('/')) {
    runtimeDeviceConfig.devicePath = devicePath;
  }
  if (pollingIntervalMs !== undefined) {
    const interval = Number(pollingIntervalMs);
    if (!Number.isFinite(interval) || interval < 500) {
      return res.status(400).json({ error: 'pollingIntervalMs must be >= 500.' });
    }
    runtimeDeviceConfig.pollingIntervalMs = interval;
  }
  if (typeof mockMode === 'boolean') {
    runtimeDeviceConfig.mockMode = mockMode;
  }

  devicePoller.restart();
  return res.json({ updated: true, config: runtimeDeviceConfig });
}

export function getLatestSensorData(_req, res) {
  const latest = sensorStore.getLatest();
  if (!latest) {
    return res.status(404).json({
      error: 'No sensor readings available yet.',
    });
  }
  return res.json({ data: latest });
}

export async function getSensorHistory(req, res, next) {
  try {
    const records = await sensorStore.getHistory(req.query.limit);
    res.json({
      count: records.length,
      storageMode: sensorStore.storageMode,
      records,
    });
  } catch (err) {
    next(err);
  }
}

export async function ingestSensorData(req, res, next) {
  try {
    const normalized = validateAndNormalizeTelemetry(req.body);
    const record = { ...normalized, source: 'live' };
    await sensorStore.saveReading(record);
    broadcastTelemetry(record);
    res.status(201).json({ accepted: true, data: record });
  } catch (err) {
    next(err);
  }
}
