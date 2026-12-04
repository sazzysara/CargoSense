import { create } from 'zustand';
import {
  DEFAULT_DEVICE_CONFIG,
  RENDER_MODES,
  VEHICLE_PROFILE,
} from '../config/truckConfig';
import { INITIAL_HARDWARE_COMPONENTS } from '../config/hardwareConfig';

const initialVisibility = Object.fromEntries(
  INITIAL_HARDWARE_COMPONENTS.map((comp) => [comp.id, true])
);

export const useTwinStore = create((set, get) => ({
  // 3D Visualization & Camera Controls
  renderMode: RENDER_MODES.HOLOGRAPHIC,
  showWireframe: true,
  showComponents: true,
  showCargoBody: true,
  showWeightMarkers: true,
  autoRotate: false,
  cameraPreset: 'iso',
  cameraRequestVersion: 0,
  zoomCommand: null,

  // Hardware Selection & Visibility
  hardwareList: INITIAL_HARDWARE_COMPONENTS,
  componentVisibility: initialVisibility,
  selectedComponentId: INITIAL_HARDWARE_COMPONENTS[0].id,

  // Vehicle Limits (configurable)
  limits: { ...VEHICLE_PROFILE.verifiedLimits },

  // Connection & Data Source State
  deviceConfig: { ...DEFAULT_DEVICE_CONFIG },
  connectionStatus: 'disconnected', // 'disconnected' | 'connecting' | 'connected' | 'mock' | 'error'
  connectionError: null,
  dataSource: 'none', // 'none' | 'mock' | 'live'
  isStale: false,
  lastUpdated: null,

  // Normalized Real-time Telemetry State (missing values remain null -> displayed as N/A)
  telemetry: {
    status: null,
    device: null,
    unit: 'kg',
    cells: null,
    cellStatus: null,
    frontLeft: null,
    frontRight: null,
    rearLeft: null,
    rearRight: null,
    total_kg: null,
    totalWeight: null,
    frontAxleWeight: null,
    rearAxleWeight: null,
    batteryVoltage: null,
    gpsStatus: null,
    controllerStatus: null,
    timestamp: null,
    raw: null,
  },

  // Historical samples for weight trend charts
  history: [],

  // --- Actions ---
  setRenderMode: (renderMode) => set({ renderMode }),
  toggleWireframe: () => set((s) => ({ showWireframe: !s.showWireframe })),
  toggleComponents: () => set((s) => ({ showComponents: !s.showComponents })),
  toggleCargoBody: () => set((s) => ({ showCargoBody: !s.showCargoBody })),
  toggleWeightMarkers: () =>
    set((s) => ({ showWeightMarkers: !s.showWeightMarkers })),
  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),

  triggerCameraPreset: (preset) =>
    set((s) => ({
      cameraPreset: preset,
      cameraRequestVersion: s.cameraRequestVersion + 1,
    })),

  triggerZoom: (direction) =>
    set((s) => ({
      zoomCommand: {
        direction,
        version: (s.zoomCommand?.version ?? 0) + 1,
      },
    })),

  selectComponent: (id) => set({ selectedComponentId: id }),

  toggleSingleComponentVisibility: (id) =>
    set((s) => ({
      componentVisibility: {
        ...s.componentVisibility,
        [id]: !s.componentVisibility[id],
      },
    })),

  setAllComponentsVisibility: (visible) =>
    set((s) => ({
      showComponents: visible,
      componentVisibility: Object.fromEntries(
        s.hardwareList.map((c) => [c.id, visible])
      ),
    })),

  updateDeviceConfig: (partial) =>
    set((s) => ({
      deviceConfig: { ...s.deviceConfig, ...partial },
    })),

  updateVerifiedLimits: (nextLimits) =>
    set({
      limits: {
        configured:
          nextLimits.maxGrossWeightKg != null ||
          nextLimits.maxFrontAxleKg != null ||
          nextLimits.maxRearAxleKg != null,
        maxGrossWeightKg: nextLimits.maxGrossWeightKg ?? null,
        maxFrontAxleKg: nextLimits.maxFrontAxleKg ?? null,
        maxRearAxleKg: nextLimits.maxRearAxleKg ?? null,
      },
    }),

  setConnectionState: ({ status, error = null, dataSource, isStale, lastUpdated }) =>
    set((s) => ({
      connectionStatus: status,
      connectionError: error,
      dataSource: dataSource ?? s.dataSource,
      isStale:
        typeof isStale === 'boolean'
          ? isStale
          : status === 'connected'
            ? false
            : Boolean(s.lastUpdated || s.telemetry.timestamp),
      lastUpdated: lastUpdated ?? s.lastUpdated,
    })),

  applyTelemetry: (normalized, source = 'live') =>
    set((s) => {
      const ts = normalized.timestamp || new Date().toISOString();
      const entry = {
        timeLabel: new Date(ts).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        totalWeight: normalized.totalWeight,
        frontAxleWeight: normalized.frontAxleWeight,
        rearAxleWeight: normalized.rearAxleWeight,
      };

      const nextHistory =
        normalized.totalWeight != null ||
        normalized.frontAxleWeight != null ||
        normalized.rearAxleWeight != null
          ? [...s.history.slice(-29), entry]
          : s.history;

      return {
        telemetry: normalized,
        dataSource: source,
        isStale: false,
        lastUpdated: ts,
        history: nextHistory,
      };
    }),

  clearTelemetry: () =>
    set({
      dataSource: 'none',
      isStale: false,
      lastUpdated: null,
      telemetry: {
        status: null,
        device: null,
        unit: 'kg',
        cells: null,
        cellStatus: null,
        frontLeft: null,
        frontRight: null,
        rearLeft: null,
        rearRight: null,
        total_kg: null,
        totalWeight: null,
        frontAxleWeight: null,
        rearAxleWeight: null,
        batteryVoltage: null,
        gpsStatus: null,
        controllerStatus: null,
        timestamp: null,
        raw: null,
      },
    }),

  setHistory: (historyItems) => set({ history: historyItems }),

  getSelectedComponent: () => {
    const { hardwareList, selectedComponentId } = get();
    return (
      hardwareList.find((c) => c.id === selectedComponentId) ?? hardwareList[0]
    );
  },
}));
