import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '256kb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'CargoSense & Digital Twin Backend API',
    version: '2.4.0',
    health: '/api/health',
    ws: '/ws',
  });
});

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
