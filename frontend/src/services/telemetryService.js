import { useTwinStore } from '../store/useTwinStore';
import {
  generateSimulatedSample,
  normalizeTelemetryPayload,
} from './sensorAdapter';

/**
 * Module 07 & 08: Real-Time Telemetry Synchronization Client
 * Supports:
 *  - 'mock': Local simulated sensor stream
 *  - 'backend': Express HTTP + native WebSocket gateway
 *  - 'direct': Direct LAN device HTTP polling or WebSocket
 */
class TelemetryClient {
  constructor() {
    this.pollTimer = null;
    this.reconnectTimer = null;
    this.ws = null;
    this.mockStep = 0;
    this.reconnectAttempts = 0;
    this.disposed = false;
  }

  stop() {
    this.disposed = true;
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.close(1000, 'Client reconfigured');
      } catch {
        // ignore close error
      }
      this.ws = null;
    }
  }

  clearTimers() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  start(config) {
    this.stop();
    this.disposed = false;
    this.reconnectAttempts = 0;

    const store = useTwinStore.getState();

    if (config.mode === 'mock') {
      store.setConnectionState({
        status: 'mock',
        error: null,
        dataSource: 'mock',
      });
      const emitMock = () => {
        const frame = generateSimulatedSample(this.mockStep++);
        useTwinStore.getState().applyTelemetry(frame, 'mock');
      };
      emitMock();
      this.pollTimer = setInterval(emitMock, config.pollingIntervalMs || 2000);
      return;
    }

    if (config.mode === 'backend') {
      this.connectBackend(config);
      return;
    }

    if (config.mode === 'direct') {
      if (config.deviceProtocol === 'ws') {
        this.connectWebSocket(`ws://${config.deviceHost}:${config.devicePort}`);
      } else {
        this.startHttpPolling(
          `http://${config.deviceHost}:${config.devicePort}/sensors`,
          config.pollingIntervalMs
        );
      }
    }
  }

  async connectBackend(config) {
    const store = useTwinStore.getState();
    store.setConnectionState({
      status: 'connecting',
      error: null,
      dataSource: 'none',
    });

    // Fetch historical records if backend is online
    try {
      const historyRes = await fetch(`${config.backendUrl}/api/sensors/history?limit=30`);
      if (historyRes.ok) {
        const json = await historyRes.json();
        if (Array.isArray(json.records) && json.records.length > 0) {
          const chartPoints = json.records.map((r) => ({
            timeLabel: r.timestamp
              ? new Date(r.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : '',
            totalWeight: r.totalWeight ?? null,
            frontAxleWeight: r.frontAxleWeight ?? null,
            rearAxleWeight: r.rearAxleWeight ?? null,
          }));
          useTwinStore.getState().setHistory(chartPoints);
        }
      }
    } catch {
      // Backend might be offline; WebSocket handler will surface error & retry
    }

    this.connectWebSocket(config.backendWsUrl);
  }

  connectWebSocket(wsUrl) {
    if (this.disposed) return;

    useTwinStore.getState().setConnectionState({
      status: 'connecting',
      error: null,
    });

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.disposed) return;
        this.reconnectAttempts = 0;
        useTwinStore.getState().setConnectionState({
          status: 'connected',
          error: null,
        });
      };

      ws.onmessage = (event) => {
        if (this.disposed) return;
        try {
          const parsed = JSON.parse(event.data);
          // Backend envelopes include { type: 'telemetry', source: 'live'|'mock', payload }
          if (parsed && parsed.type === 'telemetry' && parsed.payload) {
            const normalized = normalizeTelemetryPayload(parsed.payload);
            useTwinStore
              .getState()
              .applyTelemetry(normalized, parsed.source === 'mock' ? 'mock' : 'live');
          } else if (parsed && parsed.type === 'status') {
            // heartbeat / status frame
          } else {
            const normalized = normalizeTelemetryPayload(parsed);
            useTwinStore.getState().applyTelemetry(normalized, 'live');
          }
        } catch (err) {
          useTwinStore.getState().setConnectionState({
            status: 'error',
            error: `Invalid sensor payload: ${err.message}`,
          });
        }
      };

      ws.onerror = () => {
        if (this.disposed) return;
        useTwinStore.getState().setConnectionState({
          status: 'error',
          error: `WebSocket error connecting to ${wsUrl}`,
        });
      };

      ws.onclose = () => {
        if (this.disposed) return;
        const delayMs = Math.min(10000, 1500 * Math.pow(1.5, this.reconnectAttempts));
        this.reconnectAttempts += 1;
        useTwinStore.getState().setConnectionState({
          status: 'disconnected',
          error: `Connection closed. Retrying in ${(delayMs / 1000).toFixed(1)}s...`,
        });
        this.reconnectTimer = setTimeout(() => {
          this.connectWebSocket(wsUrl);
        }, delayMs);
      };
    } catch (err) {
      useTwinStore.getState().setConnectionState({
        status: 'error',
        error: err.message,
      });
    }
  }

  startHttpPolling(url, intervalMs = 2000) {
    const poll = async () => {
      if (this.disposed) return;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), Math.min(intervalMs, 4000));

      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} ${res.statusText}`);
        }
        const json = await res.json();
        const normalized = normalizeTelemetryPayload(json);
        useTwinStore.getState().setConnectionState({
          status: 'connected',
          error: null,
          dataSource: 'live',
        });
        useTwinStore.getState().applyTelemetry(normalized, 'live');
      } catch (err) {
        useTwinStore.getState().setConnectionState({
          status: 'error',
          error: `HTTP poll failed (${url}): ${err.message}`,
        });
      } finally {
        clearTimeout(timeoutId);
      }
    };

    useTwinStore.getState().setConnectionState({
      status: 'connecting',
      error: null,
    });
    poll();
    this.pollTimer = setInterval(poll, Math.max(500, intervalMs));
  }
}

export const telemetryClient = new TelemetryClient();
