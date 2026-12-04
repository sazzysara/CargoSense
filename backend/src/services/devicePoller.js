import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';
import { validateAndNormalizeTelemetry } from './sensorValidator.js';
import { broadcastTelemetry } from '../websocket/wsServer.js';

class DevicePoller {
  constructor() {
    this.timer = null;
    this.mockStep = 0;
    this.lastError = null;
  }

  start() {
    this.stop();
    this.tick();
    this.timer = setInterval(() => this.tick(), runtimeDeviceConfig.pollingIntervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  restart() {
    this.start();
  }

  async tick() {
    if (runtimeDeviceConfig.mockMode) {
      const wave = Math.sin(this.mockStep * 0.45);
      const frontAxleWeight = Math.round(3150 + wave * 120);
      const rearAxleWeight = Math.round(5250 - wave * 140 + Math.cos(this.mockStep * 0.3) * 90);
      this.mockStep += 1;

      const record = {
        totalWeight: frontAxleWeight + rearAxleWeight,
        frontAxleWeight,
        rearAxleWeight,
        batteryVoltage: Number((12.42 + Math.sin(this.mockStep * 0.25) * 0.14).toFixed(2)),
        gpsStatus: 'connected',
        controllerStatus: 'online',
        timestamp: new Date().toISOString(),
        source: 'mock',
      };
      this.lastError = null;
      await sensorStore.saveReading(record);
      broadcastTelemetry(record);
      return;
    }

    const url = `http://${runtimeDeviceConfig.deviceHost}:${runtimeDeviceConfig.devicePort}${runtimeDeviceConfig.devicePath}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Device responded with HTTP ${response.status}`);
      }
      const raw = await response.json();
      const normalized = validateAndNormalizeTelemetry(raw);
      const record = { ...normalized, source: 'live' };
      this.lastError = null;
      await sensorStore.saveReading(record);
      broadcastTelemetry(record);
    } catch (err) {
      this.lastError = `Device poll failed (${url}): ${err.message}`;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const devicePoller = new DevicePoller();
