import { WebSocketServer } from 'ws';
import { sensorStore } from '../models/sensorStore.js';

let wss = null;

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
        })
      );
    } else {
      socket.send(
        JSON.stringify({
          type: 'status',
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
  if (!wss) return;
  const frame = JSON.stringify({
    type: 'telemetry',
    source: record.source,
    payload: record,
  });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}
