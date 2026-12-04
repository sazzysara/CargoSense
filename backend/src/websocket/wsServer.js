import { WebSocketServer } from 'ws';
import { sensorStore } from '../models/sensorStore.js';

let wss = null;
let lastConnectionState = {
  connected: false,
  stale: false,
  lastUpdated: null,
  error: null,
};

export function initWebSocketServer(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (socket) => {
    const latest = sensorStore.getLatest();
    if (latest) {
      socket.send(
        JSON.stringify({
          type: 'telemetry',
          source: latest.source,
          payload: latest,
          connection: lastConnectionState,
        })
      );
    } else {
      socket.send(
        JSON.stringify({
          type: 'esp32_status',
          ...lastConnectionState,
          message: 'Connected to CargoSense Digital Twin WebSocket gateway',
        })
      );
    }

    socket.on('error', (err) => {
      console.error('[WS] Client socket error:', err.message);
    });
  });

  return wss;
}

export function broadcastTelemetry(record) {
  lastConnectionState = {
    connected: true,
    stale: false,
    lastUpdated: record.timestamp,
    error: null,
  };
  if (!wss) return;
  const frame = JSON.stringify({
    type: 'telemetry',
    source: record.source,
    payload: record,
    connection: lastConnectionState,
  });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}

export function broadcastConnectionStatus(statusObj) {
  lastConnectionState = {
    ...lastConnectionState,
    ...statusObj,
  };
  if (!wss) return;
  const frame = JSON.stringify({
    type: 'esp32_status',
    ...lastConnectionState,
  });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}
