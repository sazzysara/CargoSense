import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { fleetService } from './services/fleetService.js';
import { sensorStore } from './models/sensorStore.js';
import { initWebSocketServer } from './websocket/wsServer.js';
import { devicePoller } from './services/devicePoller.js';

const server = http.createServer(app);
initWebSocketServer(server);

async function startServer() {
  await sensorStore.init();
  fleetService.start(env.simTickMs);
  devicePoller.start();

  server.listen(env.port, () => {
    console.log(
      `[CargoSense Backend] API + Digital Twin Gateway listening on http://localhost:${env.port} (WS: /ws)`
    );
  });
}

async function shutdown() {
  fleetService.stop();
  devicePoller.stop();
  await sensorStore.close();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();
