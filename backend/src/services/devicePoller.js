import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';
import { parseEsp32TextPayload, validateAndNormalizeTelemetry } from './sensorValidator.js';
import { broadcastConnectionStatus, broadcastTelemetry } from '../websocket/wsServer.js';
import { fleetService } from './fleetService.js';

class DevicePoller {
  constructor() {
    this.timer = null;
    this.mockStep = 0;
    this.isPolling = false;
    this.connected = false;
    this.lastUpdated = null;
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

  getEndpointUrl() {
    const portSuffix =
      Number(runtimeDeviceConfig.devicePort) === 80 ? '' : `:${runtimeDeviceConfig.devicePort}`;
    const reqPath = runtimeDeviceConfig.devicePath || '/data';
    return `http://${runtimeDeviceConfig.deviceHost}${portSuffix}${
      reqPath.startsWith('/') ? reqPath : `/${reqPath}`
    }`;
  }

  async fetchEsp32Once() {
    const url = this.getEndpointUrl();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 900);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const text = await response.text();
      let raw = null;
      try {
        raw = JSON.parse(text);
      } catch {
        raw = parseEsp32TextPayload(text);
      }
      if (!raw) {
        throw new Error('Response is not valid ESP32 JSON');
      }
      const normalized = validateAndNormalizeTelemetry(raw);
      return {
        ...normalized,
        controllerStatus: normalized.controllerStatus || 'online',
        source: 'live',
        endpoint: url,
      };
    } catch (err) {
      throw new Error(`${url}: ${err.name === 'AbortError' ? 'Request timed out' : err.message}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async tick() {
    if (this.isPolling) return;
    this.isPolling = true;

    try {
      if (runtimeDeviceConfig.mockMode) {
        const wave = Math.sin(this.mockStep * 0.45);
        const sway = Math.cos(this.mockStep * 0.35);
        const frontLeft = Math.round(1620 + wave * 95 + sway * 55);
        const frontRight = Math.round(1530 + wave * 35 - sway * 65);
        const rearLeft = Math.round(2680 - wave * 80 + sway * 90);
        const rearRight = Math.round(2570 - wave * 60 - sway * 70);
        this.mockStep += 1;

        const normalizedMock = validateAndNormalizeTelemetry({
          frontLeft,
          frontRight,
          rearLeft,
          rearRight,
          totalWeight: frontLeft + frontRight + rearLeft + rearRight,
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
        this.connected = false;
        this.lastError = null;
        this.lastUpdated = record.timestamp;
        await sensorStore.saveReading(record);
        broadcastTelemetry(record);
        return;
      }

      const record = await this.fetchEsp32Once();
      this.connected = true;
      this.lastError = null;
      this.lastUpdated = record.timestamp;
      await sensorStore.saveReading(record);
      broadcastTelemetry(record);
      fleetService.applyLiveEsp32(record, {
        connected: true,
        stale: false,
        lastUpdated: record.timestamp,
        error: null,
      });
    } catch (err) {
      this.connected = false;
      this.lastError = `ESP32 unreachable (${err.message})`;
      const latest = sensorStore.getLatest();
      const stale = Boolean(latest && latest.source === 'live');
      broadcastConnectionStatus({
        connected: false,
        stale,
        lastUpdated: this.lastUpdated || latest?.timestamp || null,
        error: this.lastError,
      });
      fleetService.updateEsp32Status({
        connected: false,
        stale,
        lastUpdated: this.lastUpdated || latest?.timestamp || null,
        error: this.lastError,
      });
    } finally {
      this.isPolling = false;
    }
  }
}

export const devicePoller = new DevicePoller();
