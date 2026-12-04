import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';
import { parseEsp32TextPayload, validateAndNormalizeTelemetry } from './sensorValidator.js';
import { broadcastTelemetry } from '../websocket/wsServer.js';
import { fleetService } from './fleetService.js';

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

  async fetchEsp32Once() {
    const portSuffix =
      Number(runtimeDeviceConfig.devicePort) === 80 ? '' : `:${runtimeDeviceConfig.devicePort}`;
    const base = `http://${runtimeDeviceConfig.deviceHost}${portSuffix}`;
    const candidatePaths = Array.from(
      new Set([runtimeDeviceConfig.devicePath || '/', '/sensors', '/data', '/'])
    );

    let lastErr = null;
    for (const reqPath of candidatePaths) {
      const url = `${base}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const text = await response.text();
        let raw = null;
        try {
          raw = JSON.parse(text);
        } catch {
          raw = parseEsp32TextPayload(text);
        }
        if (!raw) {
          throw new Error('Response did not contain JSON or recognizable FL/FR/RL/RR sensor fields');
        }
        const normalized = validateAndNormalizeTelemetry(raw);
        return {
          ...normalized,
          controllerStatus: normalized.controllerStatus || 'online',
          source: 'live',
          endpoint: url,
        };
      } catch (err) {
        lastErr = `${url}: ${err.message}`;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    throw new Error(lastErr || `Unable to reach ESP32 at ${base}`);
  }

  async tick() {
    if (runtimeDeviceConfig.mockMode) {
      const wave = Math.sin(this.mockStep * 0.45);
      const sway = Math.cos(this.mockStep * 0.35);
      const frontLeft = Math.round(1620 + wave * 95 + sway * 55);
      const frontRight = Math.round(1530 + wave * 35 - sway * 65);
      const rearLeft = Math.round(2680 - wave * 80 + sway * 90);
      const rearRight = Math.round(2570 - wave * 60 - sway * 70);
      const frontAxleWeight = frontLeft + frontRight;
      const rearAxleWeight = rearLeft + rearRight;
      this.mockStep += 1;

      const normalizedMock = validateAndNormalizeTelemetry({
        frontLeft,
        frontRight,
        rearLeft,
        rearRight,
        totalWeight: frontAxleWeight + rearAxleWeight,
        frontAxleWeight,
        rearAxleWeight,
        batteryVoltage: Number((12.42 + Math.sin(this.mockStep * 0.25) * 0.14).toFixed(2)),
        gpsStatus: 'connected',
        controllerStatus: 'online',
        timestamp: new Date().toISOString(),
      });

      const record = {
        ...normalizedMock,
        source: 'mock',
        endpoint: `mock://esp32/${runtimeDeviceConfig.deviceHost}`,
      };
      this.lastError = null;
      await sensorStore.saveReading(record);
      broadcastTelemetry(record);
      return;
    }

    try {
      const record = await this.fetchEsp32Once();
      this.lastError = null;
      await sensorStore.saveReading(record);
      broadcastTelemetry(record);
      fleetService.applyLiveEsp32(record);
    } catch (err) {
      this.lastError = `ESP32 poll failed (${err.message})`;
    }
  }
}

export const devicePoller = new DevicePoller();
