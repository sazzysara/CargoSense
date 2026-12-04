import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  simTickMs: Number(process.env.SIM_TICK_MS || 1000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
};

// Mutable runtime ESP32 / Digital Twin device config (configurable via /api/config/device)
export const runtimeDeviceConfig = {
  deviceHost: process.env.DEVICE_HOST || '10.195.254.89',
  devicePort: Number(process.env.DEVICE_PORT) || 80,
  deviceProtocol: process.env.DEVICE_PROTOCOL || 'http',
  devicePath: process.env.DEVICE_PATH || '/',
  pollingIntervalMs: Math.max(500, Number(process.env.POLLING_INTERVAL_MS) || 1500),
  mockMode: process.env.MOCK_MODE !== 'false',
};
