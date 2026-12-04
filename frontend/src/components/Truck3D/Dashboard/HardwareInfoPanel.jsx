import { Cpu, Eye, EyeOff, MapPin, ShieldAlert } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../../../config/hardwareConfig';
import { useTwinStore } from '../../../store/useTwinStore';
import { formatMetric } from '../../../utils/weightUtils';

export default function HardwareInfoPanel() {
  const hardwareList = useTwinStore((s) => s.hardwareList);
  const selectedComponentId = useTwinStore((s) => s.selectedComponentId);
  const componentVisibility = useTwinStore((s) => s.componentVisibility);
  const telemetry = useTwinStore((s) => s.telemetry);
  const selectComponent = useTwinStore((s) => s.selectComponent);
  const toggleSingleComponentVisibility = useTwinStore(
    (s) => s.toggleSingleComponentVisibility
  );
  const setAllComponentsVisibility = useTwinStore(
    (s) => s.setAllComponentsVisibility
  );

  const selected =
    hardwareList.find((item) => item.id === selectedComponentId) ??
    hardwareList[0];

  const category =
    HARDWARE_CATEGORIES[selected.category] ?? HARDWARE_CATEGORIES.controller;

  const rawReading = selected.telemetryKey
    ? telemetry[selected.telemetryKey]
    : null;
  const formattedReading =
    typeof rawReading === 'number'
      ? formatMetric(rawReading, selected.unit ?? '', selected.unit === 'V' ? 2 : 0)
      : rawReading ?? 'N/A';

  return (
    <section className="hud-panel flex flex-col">
      <div className="hud-panel-header">
        <span className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
          Hardware Components
        </span>
        <div className="flex items-center gap-1.5 text-[10px]">
          <button
            type="button"
            onClick={() => setAllComponentsVisibility(true)}
            className="px-1.5 py-0.5 rounded border border-cyan-500/30 hover:bg-cyan-500/15 text-cyan-300 cursor-pointer"
          >
            Show All
          </button>
          <button
            type="button"
            onClick={() => setAllComponentsVisibility(false)}
            className="px-1.5 py-0.5 rounded border border-slate-600/50 hover:bg-slate-700/40 text-slate-300 cursor-pointer"
          >
            Hide All
          </button>
        </div>
      </div>

      {/* Selected Component Detail Card */}
      <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)]/60 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[var(--text-primary)] m-0">
              {selected.name}
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
              {selected.mountZone}
            </p>
          </div>
          <span
            className={`text-[10px] px-2 py-0.5 rounded border font-medium shrink-0 ${category.badgeClass}`}
          >
            {category.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2 rounded bg-black/50 border border-[var(--border-subtle)]">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
              3D Position (m)
            </span>
            <span className="hud-mono text-cyan-300">
              X:{selected.position[0].toFixed(2)} Y:{selected.position[1].toFixed(2)} Z:
              {selected.position[2].toFixed(2)}
            </span>
          </div>
          <div className="p-2 rounded bg-black/50 border border-[var(--border-subtle)]">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
              Current Reading
            </span>
            <span className="hud-mono text-emerald-300 font-semibold">
              {String(formattedReading)}
            </span>
          </div>
        </div>

        {selected.provisional && (
          <div className="flex items-center gap-1.5 text-[10px] text-amber-300/90 bg-amber-500/10 border border-amber-400/25 rounded px-2 py-1">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              Provisional mounting location — configurable in hardwareConfig.js
            </span>
          </div>
        )}

        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed m-0">
          {selected.description}
        </p>
      </div>

      {/* Component Selector & Visibility List */}
      <div className="p-2 space-y-1 max-h-52 overflow-y-auto">
        {hardwareList.map((item) => {
          const isSelected = item.id === selected.id;
          const isVisible = componentVisibility[item.id] ?? true;
          const cat =
            HARDWARE_CATEGORIES[item.category] ?? HARDWARE_CATEGORIES.controller;

          return (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-xs transition ${
                isSelected
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-cyan-500/5'
              }`}
            >
              <button
                type="button"
                onClick={() => selectComponent(item.id)}
                className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer bg-transparent border-0 p-0 text-inherit"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: cat.color,
                    boxShadow: `0 0 8px ${cat.color}`,
                  }}
                />
                <span className="truncate text-[var(--text-primary)] font-medium">
                  {item.name}
                </span>
                <MapPin className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => toggleSingleComponentVisibility(item.id)}
                title={isVisible ? 'Hide component' : 'Show component'}
                aria-label={`${isVisible ? 'Hide' : 'Show'} ${item.name}`}
                className="p-1 rounded text-[var(--text-secondary)] hover:text-cyan-300 hover:bg-cyan-500/10 cursor-pointer bg-transparent border-0"
              >
                {isVisible ? (
                  <Eye className="w-3.5 h-3.5 text-cyan-300" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
