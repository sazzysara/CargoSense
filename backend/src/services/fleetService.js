import {
  generateVehicles,
  initVehicleState,
  simulateVehicle,
  generateAlerts,
  generateWeather,
  buildLoadCellsFromWeights,
  computeRisk,
} from '../simulation/engine.js';
import { INITIAL_TRIPS } from '../data/seedData.js';
import { runtimeDeviceConfig } from '../config/env.js';
import { sensorStore } from '../models/sensorStore.js';

class FleetService {
  constructor() {
    this.tick = 0;
    this.vehicles = {};
    this.weather = generateWeather(0);
    this.alerts = [];
    this.trips = INITIAL_TRIPS;
    this.isRunning = false;
    this.intervalId = null;
    this.subscribers = new Set();
    this.esp32Status = {
      connected: false,
      stale: false,
      lastUpdated: null,
      error: null,
    };

    this.reset();
  }

  reset() {
    const initialVehicles = generateVehicles();
    this.vehicles = {};
    initialVehicles.forEach((v) => {
      this.vehicles[v.id] = initVehicleState(v);
    });
    this.tick = 0;
    this.weather = generateWeather(0);
    this.alerts = [];
  }

  start(tickMs = 1000) {
    if (this.isRunning) return;
    this.isRunning = true;
    this.intervalId = setInterval(() => {
      this.step();
    }, tickMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  mergeEsp32IntoVehicle(vs, record, statusMeta = this.esp32Status) {
    if (!vs || !record) return vs;
    const hasCorners =
      record.frontLeft != null ||
      record.frontRight != null ||
      record.rearLeft != null ||
      record.rearRight != null;

    if (!hasCorners) return vs;

    const cellMeta = record.cellStatus
      ? [
          record.cellStatus[1],
          record.cellStatus[2],
          record.cellStatus[3],
          record.cellStatus[4],
        ]
      : [];

    const loadCells = buildLoadCellsFromWeights(
      [
        record.frontLeft ?? vs.loadCells[0]?.weight ?? 0,
        record.frontRight ?? vs.loadCells[1]?.weight ?? 0,
        record.rearLeft ?? vs.loadCells[2]?.weight ?? 0,
        record.rearRight ?? vs.loadCells[3]?.weight ?? 0,
      ],
      12000,
      cellMeta
    );
    const risk = computeRisk(loadCells, vs.imu, vs.obd, vs.road, vs.vehicle.speed);

    return {
      ...vs,
      loadCells,
      risk,
      esp32Synced: true,
      esp32TotalKg: record.total_kg ?? record.totalWeight ?? null,
      esp32Cells: record.cells ?? null,
      esp32Endpoint: record.endpoint || `http://${runtimeDeviceConfig.deviceHost}${runtimeDeviceConfig.devicePath}`,
      esp32Status: {
        ...statusMeta,
        device: record.device || 'esp32-loadcell',
        unit: record.unit || 'kg',
      },
    };
  }

  applyLiveEsp32(record, statusMeta) {
    if (!record || !this.vehicles.v1) return;
    if (statusMeta) {
      this.esp32Status = { ...this.esp32Status, ...statusMeta };
    }
    this.vehicles = {
      ...this.vehicles,
      v1: this.mergeEsp32IntoVehicle(this.vehicles.v1, record, this.esp32Status),
    };
    const snapshot = this.getSnapshot();
    this.subscribers.forEach((listener) => {
      listener(snapshot);
    });
  }

  updateEsp32Status(statusMeta) {
    this.esp32Status = { ...this.esp32Status, ...statusMeta };
    const latest = sensorStore.getLatest();
    if (this.vehicles.v1) {
      const updatedV1 =
        latest && latest.source === 'live'
          ? this.mergeEsp32IntoVehicle(this.vehicles.v1, latest, this.esp32Status)
          : { ...this.vehicles.v1, esp32Status: this.esp32Status };
      this.vehicles = {
        ...this.vehicles,
        v1: updatedV1,
      };
    }
    const snapshot = this.getSnapshot();
    this.subscribers.forEach((listener) => {
      listener(snapshot);
    });
  }

  step() {
    this.tick += 1;
    this.weather = generateWeather(this.tick);

    const latestSensor = sensorStore.getLatest();
    const hasLiveEsp32 = Boolean(latestSensor && latestSensor.source === 'live');

    const updatedVehicles = {};
    Object.entries(this.vehicles).forEach(([id, vs]) => {
      const next = simulateVehicle(vs, this.tick);
      if (id === 'v1' && hasLiveEsp32) {
        updatedVehicles[id] = this.mergeEsp32IntoVehicle(next, latestSensor, this.esp32Status);
      } else if (id === 'v1') {
        updatedVehicles[id] = { ...next, esp32Status: this.esp32Status };
      } else {
        updatedVehicles[id] = next;
      }
    });

    this.vehicles = updatedVehicles;
    this.alerts = generateAlerts(Object.values(updatedVehicles), this.alerts);

    const snapshot = this.getSnapshot();
    this.subscribers.forEach((listener) => {
      listener(snapshot);
    });
  }

  getSnapshot() {
    return {
      tick: this.tick,
      vehicles: this.vehicles,
      weather: this.weather,
      alerts: this.alerts,
      trips: this.trips,
      isRunning: this.isRunning,
      esp32Mode: !runtimeDeviceConfig.mockMode,
      esp32Status: this.esp32Status,
      timestamp: new Date().toISOString(),
    };
  }

  getVehicle(vehicleId) {
    return this.vehicles[vehicleId] || Object.values(this.vehicles)[0] || null;
  }

  acknowledgeAlert(alertId) {
    let found = false;
    this.alerts = this.alerts.map((alert) => {
      if (alert.id === alertId) {
        found = true;
        return { ...alert, acknowledged: true };
      }
      return alert;
    });
    return found;
  }

  clearAlerts() {
    this.alerts = [];
  }

  subscribe(listener) {
    this.subscribers.add(listener);
    return () => {
      this.subscribers.delete(listener);
    };
  }
}

export const fleetService = new FleetService();
