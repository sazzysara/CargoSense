import { fleetService } from '../services/fleetService.js';

export function getFleetState(_req, res) {
  res.json(fleetService.getSnapshot());
}

export function getVehicleById(req, res) {
  const vehicle = fleetService.getVehicle(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  return res.json(vehicle);
}

export function streamFleetTelemetry(req, res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  sendEvent(fleetService.getSnapshot());
  const unsubscribe = fleetService.subscribe(sendEvent);

  req.on('close', () => {
    unsubscribe();
    res.end();
  });
}

export function acknowledgeAlert(req, res) {
  const updated = fleetService.acknowledgeAlert(req.params.id);
  if (!updated) {
    return res.status(404).json({ error: 'Alert not found' });
  }
  return res.json({ ok: true, alerts: fleetService.alerts });
}

export function clearAlerts(_req, res) {
  fleetService.clearAlerts();
  res.json({ ok: true, alerts: [] });
}
