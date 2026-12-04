import { useState } from 'react';
import { X, Server, ShieldCheck } from 'lucide-react';
import { useTwinStore } from '../../../store/useTwinStore';

export default function DeviceConfigModal({ isOpen, onClose }) {
  const deviceConfig = useTwinStore((s) => s.deviceConfig);
  const limits = useTwinStore((s) => s.limits);
  const updateDeviceConfig = useTwinStore((s) => s.updateDeviceConfig);
  const updateVerifiedLimits = useTwinStore((s) => s.updateVerifiedLimits);

  const [form, setForm] = useState({
    mode: deviceConfig.mode,
    deviceHost: deviceConfig.deviceHost,
    devicePort: String(deviceConfig.devicePort),
    devicePath: deviceConfig.devicePath || '/data',
    deviceProtocol: deviceConfig.deviceProtocol,
    backendUrl: deviceConfig.backendUrl,
    backendWsUrl: deviceConfig.backendWsUrl,
    pollingIntervalMs: String(deviceConfig.pollingIntervalMs),
    maxGrossWeightKg: limits.maxGrossWeightKg ?? '',
    maxFrontAxleKg: limits.maxFrontAxleKg ?? '',
    maxRearAxleKg: limits.maxRearAxleKg ?? '',
  });

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const nextConfig = {
      mode: form.mode,
      deviceHost: form.deviceHost.trim() || '10.195.254.89',
      devicePort: Number(form.devicePort) || 80,
      devicePath: form.devicePath.trim().startsWith('/')
        ? form.devicePath.trim()
        : `/${form.devicePath.trim() || 'data'}`,
      deviceProtocol: form.deviceProtocol,
      backendUrl: form.backendUrl.trim() || 'http://localhost:5000',
      backendWsUrl: form.backendWsUrl.trim() || 'ws://localhost:5000/ws',
      pollingIntervalMs: Math.max(500, Number(form.pollingIntervalMs) || 1000),
    };
    updateDeviceConfig(nextConfig);

    if (form.mode === 'backend') {
      fetch(`${nextConfig.backendUrl.replace(/\/$/, '')}/api/config/device`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceHost: nextConfig.deviceHost,
          devicePort: nextConfig.devicePort,
          devicePath: nextConfig.devicePath,
          deviceProtocol: nextConfig.deviceProtocol,
          pollingIntervalMs: nextConfig.pollingIntervalMs,
          mockMode: false,
        }),
      }).catch(() => {
        // Backend config update best-effort
      });
    }

    const parseLimit = (val) => {
      if (val === '' || val === null) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? n : null;
    };

    updateVerifiedLimits({
      maxGrossWeightKg: parseLimit(form.maxGrossWeightKg),
      maxFrontAxleKg: parseLimit(form.maxFrontAxleKg),
      maxRearAxleKg: parseLimit(form.maxRearAxleKg),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="hud-panel w-full max-w-lg border-cyan-400/50 overflow-hidden">
        <div className="hud-panel-header">
          <span className="flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-400" />
            Device &amp; Vehicle Limit Configuration
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[var(--text-secondary)] hover:text-white cursor-pointer bg-transparent border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 space-y-4 text-xs">
          {/* Telemetry Source Mode */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Telemetry Source Mode
            </label>
            <select
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
              className="w-full px-3 py-2 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="mock">Mock Mode (Simulated Test Stream)</option>
              <option value="backend">
                Digital Twin Backend Gateway (Express + WebSocket)
              </option>
              <option value="direct">
                Direct Device IP (LAN HTTP / WebSocket)
              </option>
            </select>
          </div>

          {/* Backend URLs (when using backend gateway mode) */}
          {form.mode === 'backend' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Backend HTTP URL
                </label>
                <input
                  type="text"
                  value={form.backendUrl}
                  onChange={(e) =>
                    setForm({ ...form, backendUrl: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  Backend WebSocket URL
                </label>
                <input
                  type="text"
                  value={form.backendWsUrl}
                  onChange={(e) =>
                    setForm({ ...form, backendWsUrl: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
                />
              </div>
            </div>
          )}

          {/* Device IP / Port / Path */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                ESP32 IP / Host
              </label>
              <input
                type="text"
                value={form.deviceHost}
                onChange={(e) =>
                  setForm({ ...form, deviceHost: e.target.value })
                }
                placeholder="10.195.254.89"
                className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Port
              </label>
              <input
                type="number"
                value={form.devicePort}
                onChange={(e) =>
                  setForm({ ...form, devicePort: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Path
              </label>
              <input
                type="text"
                value={form.devicePath}
                onChange={(e) =>
                  setForm({ ...form, devicePath: e.target.value })
                }
                placeholder="/data"
                className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Protocol
              </label>
              <select
                value={form.deviceProtocol}
                onChange={(e) =>
                  setForm({ ...form, deviceProtocol: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                <option value="http">HTTP Polling</option>
                <option value="ws">WebSocket Stream</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Poll Interval (ms)
              </label>
              <input
                type="number"
                min={500}
                step={250}
                value={form.pollingIntervalMs}
                onChange={(e) =>
                  setForm({ ...form, pollingIntervalMs: e.target.value })
                }
                className="w-full px-2.5 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
              />
            </div>
          </div>

          {/* Verified Vehicle Weight Limits */}
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-cyan-300 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Vehicle Weight Limits (Optional)
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mb-2 m-0">
              Leave blank unless verified against your Ashok Leyland RC / spec
              plate. Overload alerts activate only when limits are configured.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--text-secondary)] mb-1">
                  Max Gross (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Unset"
                  value={form.maxGrossWeightKg}
                  onChange={(e) =>
                    setForm({ ...form, maxGrossWeightKg: e.target.value })
                  }
                  className="w-full px-2 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--text-secondary)] mb-1">
                  Max Front (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Unset"
                  value={form.maxFrontAxleKg}
                  onChange={(e) =>
                    setForm({ ...form, maxFrontAxleKg: e.target.value })
                  }
                  className="w-full px-2 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--text-secondary)] mb-1">
                  Max Rear (kg)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Unset"
                  value={form.maxRearAxleKg}
                  onChange={(e) =>
                    setForm({ ...form, maxRearAxleKg: e.target.value })
                  }
                  className="w-full px-2 py-1.5 rounded bg-black border border-[var(--border-subtle)] text-[var(--text-primary)] hud-mono"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded border border-cyan-400 bg-cyan-500/20 hover:bg-cyan-500/30 text-[var(--cyan-primary)] font-semibold cursor-pointer"
            >
              Apply Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
