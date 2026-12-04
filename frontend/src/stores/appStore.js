import { create } from 'zustand';
import { apiClient } from '../services/apiClient';

const DEMO_USERS = {
  'admin@cargosense.io': { id: 'u1', name: 'Arun Krishnamurthy', email: 'admin@cargosense.io', role: 'admin', avatar: 'AK' },
  'fleet@cargosense.io': { id: 'u2', name: 'Meera Nair', email: 'fleet@cargosense.io', role: 'fleet_manager', avatar: 'MN' },
  'driver@cargosense.io': { id: 'u3', name: 'Rajesh Kumar', email: 'driver@cargosense.io', role: 'driver', avatar: 'RK', vehicle: 'TN-01-AB-1234' },
  'warehouse@cargosense.io': { id: 'u4', name: 'Priya Devi', email: 'warehouse@cargosense.io', role: 'warehouse_operator', avatar: 'PD' },
  'supervisor@cargosense.io': { id: 'u5', name: 'Venkat Rao', email: 'supervisor@cargosense.io', role: 'transport_supervisor', avatar: 'VR' },
};

const DEFAULT_WEATHER = {
  condition: 'Clear',
  temperature: 28,
  humidity: 65,
  windSpeed: 15,
  windDirection: 'N',
  visibility: 8500,
  precipitation: 0,
  icon: '☀️',
};

// ─── Auth Store ──────────────────────────────────────────────────────────────

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,

  login: async (email, password, role) => {
    try {
      const data = await apiClient.login({ email, password, role });
      set({ user: data.user, token: data.token, isAuthenticated: true });
    } catch {
      await new Promise((r) => setTimeout(r, 400));
      const normalized = String(email || '').trim().toLowerCase();
      const user = DEMO_USERS[normalized] || {
        id: 'u99',
        name: normalized.split('@')[0],
        email: normalized,
        role: role || 'fleet_manager',
        avatar: normalized.slice(0, 2).toUpperCase(),
      };
      set({ user, token: 'local-demo-token', isAuthenticated: true });
    }
  },

  loginWithGoogle: async () => {
    try {
      const data = await apiClient.ssoLogin('google');
      set({ user: data.user, token: data.token, isAuthenticated: true });
    } catch {
      set({ user: DEMO_USERS['fleet@cargosense.io'], token: 'local-demo-token', isAuthenticated: true });
    }
  },

  loginWithMicrosoft: async () => {
    try {
      const data = await apiClient.ssoLogin('microsoft');
      set({ user: data.user, token: data.token, isAuthenticated: true });
    } catch {
      set({ user: DEMO_USERS['admin@cargosense.io'], token: 'local-demo-token', isAuthenticated: true });
    }
  },

  logout: () => set({ user: null, token: null, isAuthenticated: false }),
}));

// ─── Theme Store ─────────────────────────────────────────────────────────────

const THEME_STORAGE_KEY = 'cargosense-darkblue-theme';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const mode = saved === 'light' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('light', mode === 'light');
    }
    return mode;
  } catch {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('light');
    }
    return 'dark';
  }
}

export const useThemeStore = create((set) => ({
  mode: getInitialTheme(),
  toggle: () =>
    set((s) => {
      const next = s.mode === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('light', next === 'light');
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return { mode: next };
    }),
  set: (mode) => {
    document.documentElement.classList.toggle('light', mode === 'light');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
    set({ mode });
  },
}));

// ─── Simulation / Telemetry Store (Backend SSE + REST) ────────────────────────

let unsubscribeStream = null;
let fallbackInterval = null;

function createFallbackVehicleMap() {
  const routes = {
    v1: [[13.0827, 80.2707], [13.12, 80.27], [13.18, 80.31], [13.25, 80.37]],
    v2: [[12.9716, 80.2209], [12.99, 80.25], [13.02, 80.31], [13.06, 80.22]],
    v3: [[12.9716, 77.5946], [12.99, 77.63], [13.02, 77.69], [13.06, 77.57]],
    v4: [[18.9667, 72.8333], [18.97, 72.84]],
    v5: [[17.385, 78.4867], [17.4, 78.5], [17.42, 78.52]],
  };
  const seeds = [
    { id: 'v1', plateNumber: 'TN-01-AB-1234', model: 'Tata Prima 4928.S', driver: 'Rajesh Kumar', status: 'online', lat: 13.0827, lng: 80.2707, speed: 65, heading: 45, fuel: 78, battery: 13.8, engineTemp: 92, rpm: 1800, odometer: 124567, route: 'Chennai → Bangalore', cargo: 'Electronics', lc: [9600, 6800, 9900, 7100] },
    { id: 'v2', plateNumber: 'TN-02-CD-5678', model: 'Ashok Leyland 3516', driver: 'Suresh Patel', status: 'online', lat: 12.9716, lng: 80.2209, speed: 42, heading: 90, fuel: 45, battery: 13.2, engineTemp: 88, rpm: 1600, odometer: 89234, route: 'Chennai → Hyderabad', cargo: 'FMCG Goods', lc: [6400, 10200, 6900, 10800] },
    { id: 'v3', plateNumber: 'KA-03-EF-9012', model: 'BharatBenz 3523R', driver: 'Anand Singh', status: 'idle', lat: 12.9716, lng: 77.5946, speed: 0, heading: 180, fuel: 92, battery: 14.1, engineTemp: 45, rpm: 800, odometer: 56789, route: 'Bangalore → Pune', cargo: 'Auto Parts', lc: [7800, 7600, 8100, 7900] },
    { id: 'v4', plateNumber: 'MH-04-GH-3456', model: 'Volvo FH16', driver: 'Vikram Sharma', status: 'maintenance', lat: 18.9667, lng: 72.8333, speed: 0, heading: 0, fuel: 30, battery: 12.8, engineTemp: 35, rpm: 0, odometer: 234567, route: undefined, cargo: 'Heavy Machinery', lc: [9100, 7400, 11100, 8200] },
    { id: 'v5', plateNumber: 'AP-05-IJ-7890', model: 'Tata Signa 4825.TK', driver: 'Ramesh Babu', status: 'online', lat: 17.385, lng: 78.4867, speed: 71, heading: 270, fuel: 62, battery: 13.6, engineTemp: 95, rpm: 1950, odometer: 178432, route: 'Hyderabad → Vijayawada', cargo: 'Cement', lc: [8500, 7200, 9100, 8800] },
  ];
  const labels = ['Front Left', 'Front Right', 'Rear Left', 'Rear Right'];
  const ids = ['fl', 'fr', 'rl', 'rr'];
  const map = {};
  seeds.forEach((v) => {
    const loadCells = ids.map((id, idx) => {
      const weight = v.lc[idx];
      const percentage = Math.round((weight / 12000) * 1000) / 10;
      return {
        id,
        label: labels[idx],
        weight,
        maxWeight: 12000,
        percentage,
        status: percentage > 90 ? 'critical' : percentage > 75 ? 'warning' : 'safe',
      };
    });
    map[v.id] = {
      vehicle: { ...v, lastSeen: new Date().toISOString() },
      loadCells,
      imu: { roll: 2.1, pitch: 1.2, yaw: 0.4, accelX: 0.12, accelY: 0.08, accelZ: 9.81, gyroX: 0.2, gyroY: 0.1, gyroZ: 0.1, vibration: 0.2, temperature: 39 },
      gps: { lat: v.lat, lng: v.lng, heading: v.heading, speed: v.speed, elevation: 120, accuracy: 3, satellites: 10, fix: true },
      obd: { rpm: v.rpm, engineTemp: v.engineTemp, batteryVoltage: v.battery, fuelLevel: v.fuel, speed: v.speed, throttlePosition: 35, intakeTemp: 42, mafRate: 18.5, fuelPressure: 350, dtcCodes: v.id === 'v4' ? ['P0128', 'P0300'] : [] },
      road: { roadType: 'Highway NH-48', curvature: 0.15, gradient: 1.2, elevation: 120, speedLimit: 80, surfaceCondition: 'Asphalt - Good', warnings: [], nextCurve: { distance: 450, radius: 320, direction: 'straight' } },
      risk: { overall: v.id === 'v2' ? 58 : 34, rollover: 32, overload: 68, speedCompliance: 72, braking: 18, level: v.id === 'v2' ? 'warning' : 'safe', factors: [], recommendedSpeed: 72 },
      route: routes[v.id],
      routeIndex: 0,
    };
  });
  return map;
}

export const useSimStore = create((set, get) => ({
  tick: 0,
  vehicles: {},
  weather: DEFAULT_WEATHER,
  alerts: [],
  trips: [],
  selectedVehicleId: 'v1',
  isRunning: false,
  backendConnected: false,

  init: async () => {
    if (unsubscribeStream) {
      unsubscribeStream();
      unsubscribeStream = null;
    }
    if (fallbackInterval) {
      clearInterval(fallbackInterval);
      fallbackInterval = null;
    }

    set({ isRunning: true });

    try {
      const initial = await apiClient.getFleetState();
      set({
        tick: initial.tick || 0,
        vehicles: initial.vehicles || {},
        weather: initial.weather || DEFAULT_WEATHER,
        alerts: initial.alerts || [],
        trips: initial.trips || [],
        backendConnected: true,
      });

      unsubscribeStream = apiClient.subscribeTelemetry(
        (snapshot) => {
          set({
            tick: snapshot.tick ?? get().tick + 1,
            vehicles: snapshot.vehicles || get().vehicles,
            weather: snapshot.weather || get().weather,
            alerts: snapshot.alerts || get().alerts,
            trips: snapshot.trips || get().trips,
            backendConnected: true,
          });
        },
        () => {
          set({ backendConnected: false });
        }
      );
    } catch {
      // Fallback if backend is unavailable
      set({
        vehicles: createFallbackVehicleMap(),
        weather: DEFAULT_WEATHER,
        backendConnected: false,
      });
      fallbackInterval = setInterval(() => {
        set((s) => ({ tick: s.tick + 1 }));
      }, 1000);
    }
  },

  selectVehicle: (id) => set({ selectedVehicleId: id }),

  acknowledgeAlert: async (id) => {
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
    }));
    try {
      await apiClient.acknowledgeAlert(id);
    } catch {
      // local state already updated optimistically
    }
  },

  clearAlerts: async () => {
    set({ alerts: [] });
    try {
      await apiClient.clearAlerts();
    } catch {
      // local state already cleared
    }
  },
}));

// ─── UI Store ─────────────────────────────────────────────────────────────────

export const useUIStore = create((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
}));
