import {
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Eye,
  Cpu,
  Box,
  Layers,
  Scale,
} from 'lucide-react';
import { RENDER_MODES } from '../../../config/truckConfig';
import { useTwinStore } from '../../../store/useTwinStore';

export default function ViewportControls() {
  const renderMode = useTwinStore((s) => s.renderMode);
  const showWireframe = useTwinStore((s) => s.showWireframe);
  const showComponents = useTwinStore((s) => s.showComponents);
  const showCargoBody = useTwinStore((s) => s.showCargoBody);
  const showWeightMarkers = useTwinStore((s) => s.showWeightMarkers);
  const autoRotate = useTwinStore((s) => s.autoRotate);
  const cameraPreset = useTwinStore((s) => s.cameraPreset);

  const setRenderMode = useTwinStore((s) => s.setRenderMode);
  const toggleWireframe = useTwinStore((s) => s.toggleWireframe);
  const toggleComponents = useTwinStore((s) => s.toggleComponents);
  const toggleCargoBody = useTwinStore((s) => s.toggleCargoBody);
  const toggleWeightMarkers = useTwinStore((s) => s.toggleWeightMarkers);
  const toggleAutoRotate = useTwinStore((s) => s.toggleAutoRotate);
  const triggerCameraPreset = useTwinStore((s) => s.triggerCameraPreset);
  const triggerZoom = useTwinStore((s) => s.triggerZoom);

  const cameraButtons = [
    { id: 'iso', label: 'Reset' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'top', label: 'Top' },
  ];

  const modeButtons = [
    { id: RENDER_MODES.HOLOGRAPHIC, label: 'Holographic' },
    { id: RENDER_MODES.WIREFRAME, label: 'Wireframe' },
    { id: RENDER_MODES.TRANSPARENT, label: 'Transparent' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 hud-panel">
      {/* Camera Presets + Zoom + 360 Rotation */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] uppercase tracking-widest text-[var(--text-muted)] mr-1 hidden sm:inline">
          Camera
        </span>
        {cameraButtons.map((btn) => {
          const active = cameraPreset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => triggerCameraPreset(btn.id)}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
                active
                  ? 'border-cyan-400 bg-cyan-500/20 text-[var(--cyan-primary)] shadow-[var(--glow-cyan)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-cyan-400/60 hover:text-cyan-200'
              }`}
            >
              {btn.id === 'iso' && <RotateCcw className="w-3 h-3" />}
              {btn.label}
            </button>
          );
        })}

        <div className="h-4 w-px bg-[var(--border-subtle)] mx-0.5" />

        <button
          type="button"
          onClick={() => triggerZoom('in')}
          title="Zoom In"
          aria-label="Zoom In"
          className="p-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-cyan-400/60 hover:text-cyan-200 transition cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => triggerZoom('out')}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="p-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-cyan-400/60 hover:text-cyan-200 transition cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleAutoRotate}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
            autoRotate
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[var(--glow-green)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-secondary)] hover:border-cyan-400/60 hover:text-cyan-200'
          }`}
        >
          <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} />
          360° Spin
        </button>
      </div>

      {/* Render Modes & Layer Visibility */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center rounded border border-[var(--border-subtle)] overflow-hidden">
          {modeButtons.map((m) => {
            const active = renderMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setRenderMode(m.id)}
                className={`px-2.5 py-1 text-xs font-medium transition cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-cyan-500/25 text-[var(--cyan-primary)]'
                    : 'bg-[var(--bg-control)] text-[var(--text-secondary)] hover:text-cyan-200'
                }`}
              >
                <Layers className="w-3 h-3 hidden sm:inline" />
                {m.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleWireframe}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
            showWireframe
              ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
              : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-muted)]'
          }`}
        >
          <Eye className="w-3 h-3" />
          Wireframe
        </button>

        <button
          type="button"
          onClick={toggleComponents}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
            showComponents
              ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-muted)]'
          }`}
        >
          <Cpu className="w-3 h-3" />
          Components
        </button>

        <button
          type="button"
          onClick={toggleCargoBody}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
            showCargoBody
              ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
              : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-muted)]'
          }`}
        >
          <Box className="w-3 h-3" />
          Cargo
        </button>

        <button
          type="button"
          onClick={toggleWeightMarkers}
          className={`px-2.5 py-1 rounded text-xs font-medium border transition cursor-pointer flex items-center gap-1 ${
            showWeightMarkers
              ? 'border-sky-400/70 bg-sky-500/15 text-sky-200'
              : 'border-[var(--border-subtle)] bg-[var(--bg-control)] text-[var(--text-muted)]'
          }`}
        >
          <Scale className="w-3 h-3" />
          Weights
        </button>
      </div>
    </div>
  );
}
