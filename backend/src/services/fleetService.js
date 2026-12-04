import {
  generateVehicles,
  initVehicleState,
  simulateVehicle,
  generateAlerts,
  generateWeather,
} from '../simulation/engine.js';
import { INITIAL_TRIPS } from '../data/seedData.js';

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

  step() {
    this.tick += 1;
    this.weather = generateWeather(this.tick);

    const updatedVehicles = {};
    Object.entries(this.vehicles).forEach(([id, vs]) => {
      updatedVehicles[id] = simulateVehicle(vs, this.tick);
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
