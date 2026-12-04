import {
  Activity,
  Cpu,
  Radio,
  Server,
  Wifi,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { VEHICLE_PROFILE } from '../../../config/truckConfig';
import { useTwinStore } from '../../../store/useTwinStore';

const STATUS_BADGE = {
  connected: {
    label: 'CONNECTED',
    classes: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300',
    icon: Wifi,
  },
  mock: {
    label: 'SIMULATED (MOCK)',
    classes: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
    icon: Radio,
  },
  connecting: {
    label: 'CONNECTING...',
    classes: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300',
    icon: Activity,
  },
  error: {
    label: 'DISCONNECTED',
    classes: 'border-rose-400/50 bg-rose-500/15 text-rose-300',
    icon: AlertTriangle,
  },
  disconnected: {
    label: 'DISCONNECTED',
    classes: 'border-slate-600/60 bg-slate-800/40 text-slate-400',
    icon: WifiOff,
  },
};

export default function TopNav({ onOpenConfigModal }) {
  const connectionStatus = useTwinStore((s) => s.connectionStatus);
  const deviceConfig = useTwinStore((s) => s.deviceConfig);
  const telemetry = useTwinStore((s) => s.telemetry);
  const dataSource = useTwinStore((s) => s.dataSource);
  const isStale = useTwinStore((s) => s.isStale);
  const lastUpdated = useTwinStore((s) => s.lastUpdated);

  const badge = STATUS_BADGE[connectionStatus] ?? STATUS_BADGE.disconnected;
  const StatusIcon = badge.icon;

  return (
    <header className="w-full border-b border-[var(--border-subtle)] bg-[#02070d]/95 backdrop-blur-md px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
      {/* Left: Brand & Vehicle Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-lg border border-cyan-400/50 bg-cyan-500/10 flex items-center justify-center shadow-[var(--glow-cyan)] shrink-0">
          <Cpu className="w-5 h-5 text-[var(--cyan-primary)]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-sm sm:text-base font-bold tracking-[0.18em] text-[var(--cyan-primary)] uppercase m-0">
              DIGITAL TWIN
            </h1>
            <span className="text-xs text-[var(--text-muted)]">|</span>
            <span className="text-xs sm:text-sm font-semibold tracking-widest text-[var(--text-primary)] uppercase">
              {VEHICLE_PROFILE.brand}
            </span>
            {VEHICLE_PROFILE.isApproximate && (
              <span
                title={VEHICLE_PROFILE.approximationNote}
                className="text-[10px] font-medium px-2 py-0.5 rounded border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 uppercase tracking-wider"
              >
                Approx. Geometry
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] truncate m-0">
            {VEHICLE_PROFILE.modelLabel} · Units: meters (m)
          </p>
        </div>
      </div>

      {/* Right: Connection Status & Device Endpoint */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-control)] text-xs text-[var(--text-secondary)] hud-mono">
          <Server className="w-3.5 h-3.5 text-cyan-400" />
          <span>
            {deviceConfig.mode === 'mock'
              ? 'MOCK STREAM'
              : `${deviceConfig.deviceProtocol.toUpperCase()}://${deviceConfig.deviceHost}:${deviceConfig.devicePort}${deviceConfig.devicePath || '/data'}`}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-semibold tracking-wider ${badge.classes}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          <span>{badge.label}</span>
        </div>

        {isStale && (
          <span className="px-2 py-0.5 rounded border border-amber-400/50 bg-amber-500/15 text-amber-300 text-[10px] font-bold tracking-wider uppercase hud-mono">
            STALE DATA
          </span>
        )}

        <div className="hidden sm:flex flex-col items-end text-[10px] text-[var(--text-muted)] hud-mono leading-tight">
          <span>SRC: {dataSource.toUpperCase()}</span>
          <span>
            {lastUpdated || telemetry.timestamp
              ? new Date(lastUpdated || telemetry.timestamp).toLocaleTimeString()
              : 'NO FRAME'}
          </span>
        </div>

        {onOpenConfigModal && (
          <button
            type="button"
            onClick={onOpenConfigModal}
            className="px-3 py-1.5 rounded border border-[var(--border-strong)] bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-medium text-[var(--cyan-primary)] transition cursor-pointer"
          >
            Device Setup
          </button>
        )}
      </div>
    </header>
  );
}
