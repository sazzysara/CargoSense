import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';
import { validateAndNormalizeTelemetry } from '../services/sensorValidator.js';
import { broadcastTelemetry } from '../websocket/wsServer.js';
import { devicePoller } from '../services/devicePoller.js';
import { fleetService } from '../services/fleetService.js';

export function getTwinHealth(_req, res) {
  res.json({
    status: 'ok',
    service: 'cargosense-digital-twin',
    storageMode: sensorStore.storageMode,
    mockMode: runtimeDeviceConfig.mockMode,
    connected: devicePoller.connected,
    lastUpdated: devicePoller.lastUpdated,
    lastPollerError: devicePoller.lastError,
    timestamp: new Date().toISOString(),
  });
}

export function getDeviceConfig(_req, res) {
  res.json({
    config: runtimeDeviceConfig,
    connected: devicePoller.connected,
    lastUpdated: devicePoller.lastUpdated,
    lastPollerError: devicePoller.lastError,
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
      connected: devicePoller.connected,
      stale: false,
      lastUpdated: devicePoller.lastUpdated,
      error: devicePoller.lastError || 'No ESP32 sensor readings received yet.',
      config: runtimeDeviceConfig,
    });
  }
  return res.json({
    data: latest,
    connected: devicePoller.connected,
    stale: !devicePoller.connected && latest.source === 'live',
    lastUpdated: devicePoller.lastUpdated || latest.timestamp,
    lastPollerError: devicePoller.lastError,
    config: runtimeDeviceConfig,
  });
}

export async function getEsp32LiveProxy(_req, res) {
  try {
    const record = await devicePoller.fetchEsp32Once();
    devicePoller.connected = true;
    devicePoller.lastError = null;
    devicePoller.lastUpdated = record.timestamp;
    await sensorStore.saveReading(record);
    broadcastTelemetry(record);
    fleetService.applyLiveEsp32(record, {
      connected: true,
      stale: false,
      lastUpdated: record.timestamp,
      error: null,
    });
    return res.json({
      ok: true,
      connected: true,
      stale: false,
      lastUpdated: record.timestamp,
      data: record,
    });
  } catch (err) {
    devicePoller.connected = false;
    devicePoller.lastError = `ESP32 unreachable (${err.message})`;
    const latest = sensorStore.getLatest();
    const stale = Boolean(latest && latest.source === 'live');
    fleetService.updateEsp32Status({
      connected: false,
      stale,
      lastUpdated: devicePoller.lastUpdated || latest?.timestamp || null,
      error: devicePoller.lastError,
    });
    return res.status(502).json({
      ok: false,
      connected: false,
      stale,
      lastUpdated: devicePoller.lastUpdated || latest?.timestamp || null,
      error: devicePoller.lastError,
      data: stale ? latest : null,
      endpoint: devicePoller.getEndpointUrl(),
    });
  }
}

export async function pollEsp32Now(req, res) {
  return getEsp32LiveProxy(req, res);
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
    devicePoller.connected = true;
    devicePoller.lastError = null;
    devicePoller.lastUpdated = record.timestamp;
    await sensorStore.saveReading(record);
    broadcastTelemetry(record);
    fleetService.applyLiveEsp32(record, {
      connected: true,
      stale: false,
      lastUpdated: record.timestamp,
      error: null,
    });
    res.status(201).json({ accepted: true, data: record });
  } catch (err) {
    next(err);
  }
}
