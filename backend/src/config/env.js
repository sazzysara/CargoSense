import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  simTickMs: Number(process.env.SIM_TICK_MS || 1000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
};

// Mutable runtime Digital Twin device config (configurable via /api/config/device)
export const runtimeDeviceConfig = {
  deviceHost: process.env.DEVICE_HOST || '192.168.1.100',
  devicePort: Number(process.env.DEVICE_PORT) || 5000,
  deviceProtocol: process.env.DEVICE_PROTOCOL || 'http',
  devicePath: process.env.DEVICE_PATH || '/sensors',
  pollingIntervalMs: Math.max(500, Number(process.env.POLLING_INTERVAL_MS) || 2000),
  mockMode: process.env.MOCK_MODE !== 'false',
};
