import { Activity, BatteryCharging, Cpu, Satellite, Wifi } from 'lucide-react';
import { useTwinStore } from '../../../store/useTwinStore';
import { formatMetric } from '../../../utils/weightUtils';

function StatusPill({ value }) {
  if (!value) {
    return (
      <span className="text-[11px] px-2 py-0.5 rounded border border-slate-700 bg-slate-900/60 text-slate-400 hud-mono">
        N/A
      </span>
    );
  }

  const normalized = String(value).toLowerCase();
  const isHealthy = ['online', 'connected', 'ok', 'active', 'ready'].includes(
    normalized
  );

  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded border font-medium uppercase tracking-wider hud-mono ${
        isHealthy
          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
          : 'border-amber-400/50 bg-amber-500/15 text-amber-300'
      }`}
    >
      {String(value)}
    </span>
  );
}

export default function SensorData() {
  const telemetry = useTwinStore((s) => s.telemetry);
  const dataSource = useTwinStore((s) => s.dataSource);
  const connectionStatus = useTwinStore((s) => s.connectionStatus);
  const connectionError = useTwinStore((s) => s.connectionError);
  const isStale = useTwinStore((s) => s.isStale);
  const lastUpdated = useTwinStore((s) => s.lastUpdated);

  const batteryAvailable = typeof telemetry.batteryVoltage === 'number';
  const frontAvailable = typeof telemetry.frontAxleWeight === 'number';
  const rearAvailable = typeof telemetry.rearAxleWeight === 'number';

  return (
    <section className="hud-panel flex flex-col">
      <div className="hud-panel-header">
        <span className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          Vehicle Telemetry &amp; Sensors
        </span>
        <span className="text-[10px] hud-mono text-[var(--text-secondary)]">
          {dataSource === 'mock'
            ? 'SIMULATED'
            : dataSource === 'live'
              ? isStale
                ? 'ESP32 (STALE)'
                : 'ESP32 LIVE'
              : 'AWAITING DATA'}
        </span>
      </div>

      <div className="p-3 space-y-3">
        {connectionError && (
          <div className="text-[11px] px-2.5 py-1.5 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300">
            {connectionError}
          </div>
        )}

        {/* Primary Telemetry Cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-black/50">
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
              <span>Battery Voltage</span>
              <BatteryCharging className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-lg font-bold hud-mono text-[var(--text-primary)] mt-1">
              {formatMetric(telemetry.batteryVoltage, 'V', 2)}
            </div>
            <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
              {batteryAvailable ? 'Sensor Reporting' : 'No Reading'}
            </div>
          </div>

          <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-black/50">
            <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
              <span>Gross Weight</span>
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="text-lg font-bold hud-mono text-[var(--cyan-primary)] mt-1">
              {formatMetric(telemetry.totalWeight, 'kg')}
            </div>
            <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
              {telemetry.totalWeight != null ? 'Active Frame' : 'No Reading'}
            </div>
          </div>
        </div>

        {/* Sensor Status Matrix */}
        <div className="space-y-1.5 pt-1">
          <div className="text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
            Subsystem Health
          </div>

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-black/45 border border-[var(--border-subtle)] text-xs">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              ESP32 Controller
            </span>
            <StatusPill value={telemetry.controllerStatus} />
          </div>

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-black/45 border border-[var(--border-subtle)] text-xs">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Satellite className="w-3.5 h-3.5 text-sky-400" />
              GPS / GNSS Link
            </span>
            <StatusPill value={telemetry.gpsStatus} />
          </div>

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded bg-black/45 border border-[var(--border-subtle)] text-xs">
            <span className="flex items-center gap-2 text-[var(--text-secondary)]">
              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
              Front / Rear Load Cells
            </span>
            <StatusPill
              value={
                frontAvailable && rearAvailable
                  ? 'ACTIVE'
                  : frontAvailable || rearAvailable
                    ? 'PARTIAL'
                    : null
              }
            />
          </div>
        </div>

        {/* Timestamp & Link Footer */}
        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] hud-mono pt-1 border-t border-[var(--border-subtle)]">
          <span>
            LINK: {connectionStatus === 'connected' ? 'CONNECTED' : 'DISCONNECTED'}
            {isStale ? ' (STALE)' : ''}
          </span>
          <span>
            UPDATED:{' '}
            {lastUpdated || telemetry.timestamp
              ? new Date(lastUpdated || telemetry.timestamp).toLocaleTimeString()
              : 'N/A'}
          </span>
        </div>
      </div>
    </section>
  );
}
