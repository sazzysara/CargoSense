import { useTwinStore } from '../store/useTwinStore';
import {
  generateSimulatedSample,
  normalizeTelemetryPayload,
} from './sensorAdapter';

/**
 * Real-Time Telemetry Synchronization Client
 * Supports:
 *  - 'backend': Express HTTP (/api/esp32/data + /api/sensors/history) + WebSocket (/ws)
 *  - 'direct': Direct browser HTTP GET polling to `http://<deviceHost>:<devicePort><devicePath>`
 *  - 'mock': Explicit simulated test stream (never used as fallback for failed live requests)
 */
class TelemetryClient {
  constructor() {
    this.pollTimer = null;
    this.reconnectTimer = null;
    this.ws = null;
    this.mockStep = 0;
    this.reconnectAttempts = 0;
    this.isFetching = false;
    this.disposed = false;
  }

  stop() {
    this.disposed = true;
    this.isFetching = false;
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
        isStale: false,
      });
      const emitMock = () => {
        const frame = generateSimulatedSample(this.mockStep++);
        useTwinStore.getState().applyTelemetry(frame, 'mock');
      };
      emitMock();
      this.pollTimer = setInterval(emitMock, config.pollingIntervalMs || 1000);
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
        const portSuffix =
          Number(config.devicePort) === 80 || !config.devicePort ? '' : `:${config.devicePort}`;
        const path = config.devicePath || '/data';
        const url = `http://${config.deviceHost}${portSuffix}${path.startsWith('/') ? path : `/${path}`}`;
        this.startHttpPolling(url, config.pollingIntervalMs || 1000);
      }
    }
  }

  async connectBackend(config) {
    const store = useTwinStore.getState();
    store.setConnectionState({
      status: 'connecting',
      error: null,
    });

    const apiBase = config.backendUrl || '';

    // Immediately fetch current ESP32 reading and history on dashboard load
    try {
      const [latestRes, historyRes] = await Promise.allSettled([
        fetch(`${apiBase}/api/esp32/data`),
        fetch(`${apiBase}/api/sensors/history?limit=30`),
      ]);

      if (historyRes.status === 'fulfilled' && historyRes.value.ok) {
        const json = await historyRes.value.json();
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

      if (latestRes.status === 'fulfilled') {
        const payload = await latestRes.value.json().catch(() => null);
        if (latestRes.value.ok && payload?.data) {
          const normalized = normalizeTelemetryPayload(payload.data);
          useTwinStore.getState().applyTelemetry(normalized, 'live');
          useTwinStore.getState().setConnectionState({
            status: 'connected',
            error: null,
            dataSource: 'live',
            isStale: false,
            lastUpdated: payload.lastUpdated || normalized.timestamp,
          });
        } else if (payload?.data) {
          // Preserve last valid reading as stale without replacing with 0
          const normalized = normalizeTelemetryPayload(payload.data);
          useTwinStore.getState().applyTelemetry(normalized, 'live');
          useTwinStore.getState().setConnectionState({
            status: 'disconnected',
            error: payload.error || 'ESP32 unreachable',
            dataSource: 'live',
            isStale: true,
            lastUpdated: payload.lastUpdated || normalized.timestamp,
          });
        } else if (payload?.error) {
          useTwinStore.getState().setConnectionState({
            status: 'disconnected',
            error: payload.error,
            isStale: Boolean(useTwinStore.getState().lastUpdated),
          });
        }
      }
    } catch {
      // Backend WebSocket handler will retry
    }

    this.connectWebSocket(config.backendWsUrl);
  }

  connectWebSocket(wsUrl) {
    if (this.disposed) return;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.disposed) return;
        this.reconnectAttempts = 0;
      };

      ws.onmessage = (event) => {
        if (this.disposed) return;
        try {
          const parsed = JSON.parse(event.data);

          if (parsed && parsed.type === 'esp32_status') {
            const hasSaved = Boolean(useTwinStore.getState().lastUpdated);
            useTwinStore.getState().setConnectionState({
              status: parsed.connected ? 'connected' : 'disconnected',
              error: parsed.error || null,
              isStale: !parsed.connected && (parsed.stale || hasSaved),
              lastUpdated: parsed.lastUpdated || useTwinStore.getState().lastUpdated,
            });
            return;
          }

          if (parsed && parsed.type === 'telemetry' && parsed.payload) {
            const normalized = normalizeTelemetryPayload(parsed.payload);
            const src = parsed.source === 'mock' ? 'mock' : 'live';
            useTwinStore.getState().applyTelemetry(normalized, src);
            useTwinStore.getState().setConnectionState({
              status: src === 'mock' ? 'mock' : parsed.connection?.connected === false ? 'disconnected' : 'connected',
              error: parsed.connection?.error || null,
              dataSource: src,
              isStale: Boolean(parsed.connection?.stale),
              lastUpdated: normalized.timestamp,
            });
          } else {
            const normalized = normalizeTelemetryPayload(parsed);
            useTwinStore.getState().applyTelemetry(normalized, 'live');
            useTwinStore.getState().setConnectionState({
              status: 'connected',
              error: null,
              dataSource: 'live',
              isStale: false,
              lastUpdated: normalized.timestamp,
            });
          }
        } catch (err) {
          useTwinStore.getState().setConnectionState({
            status: 'disconnected',
            error: `Invalid sensor payload: ${err.message}`,
            isStale: Boolean(useTwinStore.getState().lastUpdated),
          });
        }
      };

      ws.onerror = () => {
        if (this.disposed) return;
        useTwinStore.getState().setConnectionState({
          status: 'disconnected',
          error: `WebSocket error connecting to ${wsUrl}`,
          isStale: Boolean(useTwinStore.getState().lastUpdated),
        });
      };

      ws.onclose = () => {
        if (this.disposed) return;
        const delayMs = Math.min(10000, 1500 * Math.pow(1.5, this.reconnectAttempts));
        this.reconnectAttempts += 1;
        useTwinStore.getState().setConnectionState({
          status: 'disconnected',
          error: `Gateway disconnected. Retrying in ${(delayMs / 1000).toFixed(1)}s...`,
          isStale: Boolean(useTwinStore.getState().lastUpdated),
        });
        this.reconnectTimer = setTimeout(() => {
          this.connectWebSocket(wsUrl);
        }, delayMs);
      };
    } catch (err) {
      useTwinStore.getState().setConnectionState({
        status: 'disconnected',
        error: err.message,
        isStale: Boolean(useTwinStore.getState().lastUpdated),
      });
    }
  }

  startHttpPolling(url, intervalMs = 1000) {
    const poll = async () => {
      if (this.disposed || this.isFetching) return;
      this.isFetching = true;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 900);

      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} ${res.statusText}`);
        }
        const json = await res.json();
        const normalized = normalizeTelemetryPayload(json);
        useTwinStore.getState().applyTelemetry(normalized, 'live');
        useTwinStore.getState().setConnectionState({
          status: 'connected',
          error: null,
          dataSource: 'live',
          isStale: false,
          lastUpdated: normalized.timestamp,
        });
      } catch (err) {
        // Keep last valid readings intact, mark DISCONNECTED + STALE
        const hasSaved = Boolean(useTwinStore.getState().lastUpdated);
        useTwinStore.getState().setConnectionState({
          status: 'disconnected',
          error: `ESP32 poll failed (${url}): ${err.name === 'AbortError' ? 'Timeout' : err.message}`,
          isStale: hasSaved,
        });
      } finally {
        clearTimeout(timeoutId);
        this.isFetching = false;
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
