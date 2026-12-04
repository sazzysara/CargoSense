import { fleetService } from '../services/fleetService.js';
import {
  getAnalyticsData,
  getMaintenanceSchedule,
  buildReportCsv,
  getSettings,
  updateSettings,
} from '../services/analyticsService.js';

export function fetchAnalytics(req, res) {
  const period = req.query.period || 'Weekly';
  res.json(getAnalyticsData(period));
}

export function fetchMaintenance(_req, res) {
  res.json({ schedule: getMaintenanceSchedule() });
}

export function downloadReport(req, res) {
  const { type } = req.params;
  if (!['trip', 'risk', 'maintenance'].includes(type)) {
    return res.status(400).json({ error: 'Invalid report type' });
  }
  const vehicles = Object.values(fleetService.vehicles);
  const csv = buildReportCsv(type, vehicles);
  const date = new Date().toISOString().split('T')[0];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${date}.csv"`);
  return res.send(csv);
}

export function fetchSettings(_req, res) {
  res.json(getSettings());
}

export function saveSettings(req, res) {
  const updated = updateSettings(req.body || {});
  res.json(updated);
}
