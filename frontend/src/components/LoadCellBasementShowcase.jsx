import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Cpu, RefreshCw, Radio, Wifi, WifiOff, ArrowLeft, ArrowRight, Scale } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { formatTime } from '../utils/formatters';

const DEFAULT_ESP32_HOST = '10.195.254.89';

function computeCornerStatus(weight, maxWeight = 12000) {
  const pct = maxWeight > 0 ? (weight / maxWeight) * 100 : 0;
  if (pct > 90) return 'critical';
  if (pct > 75) return 'warning';
  return 'safe';
}

function getStatusColor(status) {
  if (status === 'critical') return '#FF2D92';
  if (status === 'warning') return '#f59e0b';
  return '#22c55e';
}

export default function LoadCellBasementShowcase({ simLoadCells = [], vehiclePlate = 'TN-01-AB-1234' }) {
  const [sourceMode, setSourceMode] = useState('sim'); // 'esp32' | 'sim'
  const [espHost, setEspHost] = useState(DEFAULT_ESP32_HOST);
  const [espPath, setEspPath] = useState('/');
  const [espData, setEspData] = useState(null);
  const [espError, setEspError] = useState('');
  const [polling, setPolling] = useState(false);

  const fetchEsp32 = useCallback(async () => {
    try {
      const res = await apiClient.pollEsp32Now();
      if (res?.data) {
        setEspData(res.data);
        setEspError('');
      }
    } catch (err) {
      setEspError(err.message || `Cannot reach http://${espHost}`);
      try {
        const latest = await apiClient.getLatestSensors();
        if (latest?.data && latest.data.source === 'live') {
          setEspData(latest.data);
        }
      } catch {
        // ignore secondary check
      }
    }
  }, [espHost]);

  const connectEsp32 = async () => {
    setPolling(true);
    setSourceMode('esp32');
    setEspError('');
    try {
      await apiClient.updateDeviceConfig({
        deviceHost: espHost.trim() || DEFAULT_ESP32_HOST,
        devicePort: 80,
        deviceProtocol: 'http',
        devicePath: espPath.startsWith('/') ? espPath : `/${espPath}`,
        pollingIntervalMs: 1500,
        mockMode: false,
      });
      await fetchEsp32();
    } catch (err) {
      setEspError(err.message || `Failed to configure ESP32 at http://${espHost}`);
    } finally {
      setPolling(false);
    }
  };

  const switchToSim = async () => {
    setSourceMode('sim');
    setEspError('');
    try {
      await apiClient.updateDeviceConfig({ mockMode: true });
    } catch {
      // ignore if backend offline
    }
  };

  useEffect(() => {
    apiClient
      .getDeviceConfig()
      .then((res) => {
        if (res?.config) {
          if (res.config.deviceHost) setEspHost(res.config.deviceHost);
          if (res.config.devicePath) setEspPath(res.config.devicePath);
          if (res.config.mockMode === false) {
            setSourceMode('esp32');
            fetchEsp32();
          }
        }
      })
      .catch(() => {
        // ignore if backend offline
      });
  }, []);

  useEffect(() => {
    if (sourceMode !== 'esp32') return undefined;
    const id = setInterval(() => {
      fetchEsp32();
    }, 1500);
    return () => clearInterval(id);
  }, [sourceMode, fetchEsp32]);

  const useLiveEsp = sourceMode === 'esp32' && espData;

  const flWeight = useLiveEsp ? (espData.frontLeft ?? 0) : (simLoadCells[0]?.weight ?? 0);
  const frWeight = useLiveEsp ? (espData.frontRight ?? 0) : (simLoadCells[1]?.weight ?? 0);
  const rlWeight = useLiveEsp ? (espData.rearLeft ?? 0) : (simLoadCells[2]?.weight ?? 0);
  const rrWeight = useLiveEsp ? (espData.rearRight ?? 0) : (simLoadCells[3]?.weight ?? 0);

  const maxCornerKg = useLiveEsp ? Math.max(500, flWeight, frWeight, rlWeight, rrWeight, 5000) : 12000;

  const corners = [
    {
      id: 'fl',
      code: 'FL',
      label: 'Front Left',
      mount: 'Basement Front-Left Corner (CH1)',
      axle: 'Front Axle · Left',
      weight: flWeight,
      maxWeight: maxCornerKg,
      status: useLiveEsp ? computeCornerStatus(flWeight, maxCornerKg) : (simLoadCells[0]?.status || 'safe'),
    },
    {
      id: 'fr',
      code: 'FR',
      label: 'Front Right',
      mount: 'Basement Front-Right Corner (CH2)',
      axle: 'Front Axle · Right',
      weight: frWeight,
      maxWeight: maxCornerKg,
      status: useLiveEsp ? computeCornerStatus(frWeight, maxCornerKg) : (simLoadCells[1]?.status || 'safe'),
    },
    {
      id: 'rl',
      code: 'RL',
      label: 'Rear Left',
      mount: 'Basement Rear-Left Corner (CH3)',
      axle: 'Rear Axle · Left',
      weight: rlWeight,
      maxWeight: maxCornerKg,
      status: useLiveEsp ? computeCornerStatus(rlWeight, maxCornerKg) : (simLoadCells[2]?.status || 'safe'),
    },
    {
      id: 'rr',
      code: 'RR',
      label: 'Rear Right',
      mount: 'Basement Rear-Right Corner (CH4)',
      axle: 'Rear Axle · Right',
      weight: rrWeight,
      maxWeight: maxCornerKg,
      status: useLiveEsp ? computeCornerStatus(rrWeight, maxCornerKg) : (simLoadCells[3]?.status || 'safe'),
    },
  ];

  const frontAxle = flWeight + frWeight;
  const rearAxle = rlWeight + rrWeight;
  const leftSide = flWeight + rlWeight;
  const rightSide = frWeight + rrWeight;
  const totalWeight = frontAxle + rearAxle;

  const frontPct = totalWeight > 0 ? (frontAxle / totalWeight) * 100 : 50;
  const rearPct = totalWeight > 0 ? (rearAxle / totalWeight) * 100 : 50;
  const leftPct = totalWeight > 0 ? (leftSide / totalWeight) * 100 : 50;
  const rightPct = totalWeight > 0 ? (rightSide / totalWeight) * 100 : 50;
  const lateralImbalance = totalWeight > 0 ? (Math.abs(leftSide - rightSide) / totalWeight) * 100 : 0;
  const heavySide = leftSide > rightSide ? 'left' : rightSide > leftSide ? 'right' : 'balanced';

  const cogLeftPct = Math.max(18, Math.min(82, rightPct));
  const cogTopPct = Math.max(18, Math.min(82, rearPct));

  const activeSourceLabel = useLiveEsp ? `ESP32 · ${espHost}` : `FLEET SIM · ${vehiclePlate}`;
  const updatedTime = useLiveEsp ? formatTime(espData.timestamp) : formatTime(new Date());

  return (
    <div className="space-y-5">
      {/* ESP32 Gateway Control Strip */}
      <div className="cs-card border-[#007BA7]/40">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#007BA7] to-[#FF2D92] flex items-center justify-center shrink-0 shadow-md">
              <Cpu size={19} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[var(--foreground)]">ESP32 4-Load-Cell Basement Telemetry</h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    sourceMode === 'esp32' && !espError
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : sourceMode === 'esp32' && espError
                        ? 'bg-[#FF2D92]/15 border-[#FF2D92]/50 text-[#FF2D92]'
                        : 'bg-[#007BA7]/20 border-[#007BA7]/45 text-[#7ecce8]'
                  }`}
                >
                  {sourceMode === 'esp32' && !espError ? (
                    <>
                      <Wifi size={11} /> ESP32 LIVE
                    </>
                  ) : sourceMode === 'esp32' && espError ? (
                    <>
                      <WifiOff size={11} /> ESP32 UNREACHABLE
                    </>
                  ) : (
                    <>
                      <Radio size={11} /> FLEET SIMULATION
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5 font-mono">
                Endpoint: http://{espHost}
                {espPath} · Channels: FL, FR, RL, RR · Updated: {updatedTime}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={espHost}
              onChange={(e) => setEspHost(e.target.value)}
              placeholder="10.195.254.89"
              aria-label="ESP32 IP Address"
              className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-xs font-mono text-[var(--foreground)] w-36 focus:outline-none focus:border-[#007BA7]"
            />
            <input
              type="text"
              value={espPath}
              onChange={(e) => setEspPath(e.target.value)}
              placeholder="/"
              aria-label="ESP32 Endpoint Path"
              className="h-9 px-2.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-xs font-mono text-[var(--foreground)] w-20 focus:outline-none focus:border-[#007BA7]"
            />
            <button
              onClick={connectEsp32}
              disabled={polling}
              className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#007BA7] to-[#FF2D92] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={polling ? 'animate-spin' : ''} />
              {sourceMode === 'esp32' ? 'Refresh ESP32' : 'Connect ESP32'}
            </button>
            {sourceMode === 'esp32' && (
              <button
                onClick={switchToSim}
                className="h-9 px-3 rounded-xl bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold text-[var(--foreground)] hover:border-[#007BA7] cursor-pointer"
              >
                Use Fleet Sim
              </button>
            )}
          </div>
        </div>

        {espError && sourceMode === 'esp32' && (
          <div className="mt-3 px-3 py-2 rounded-xl bg-[#FF2D92]/10 border border-[#FF2D92]/40 text-[11px] font-mono text-[#ff8ac4]">
            {espError} — showing last available / fallback values until `http://{espHost}` responds with FL/FR/RL/RR readings.
          </div>
        )}
      </div>

      {/* Basement Visual + Real-Time Weight Distribution Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Basement Where 4 Load Cells Are Placed */}
        <div className="xl:col-span-6 cs-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] tracking-wider">
                4-LOAD-CELL BASEMENT CHASSIS PLATFORM
              </h3>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Physical placement of FL, FR, RL &amp; RR load cells on the truck basement frame
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#007BA7]/20 border border-[#007BA7]/45 text-[#7ecce8]">
              {activeSourceLabel}
            </span>
          </div>

          {/* Orientation Header */}
          <div className="text-center text-[10px] font-mono font-bold tracking-[0.2em] text-[#007BA7] mb-2">
            ▲ CABIN / FRONT AXLE ▲
          </div>

          {/* Basement Steel Deck */}
          <div className="relative rounded-2xl bg-[#0A0A0A] border-2 border-[#007BA7]/55 p-4 sm:p-5 overflow-hidden shadow-inner">
            {/* Chassis Grid & Crossmembers */}
            <svg
              viewBox="0 0 400 280"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
              preserveAspectRatio="none"
            >
              {/* Longitudinal steel chassis rails */}
              <rect x="65" y="18" width="12" height="244" rx="3" fill="#007BA7" fillOpacity="0.35" stroke="#007BA7" strokeWidth="1" />
              <rect x="323" y="18" width="12" height="244" rx="3" fill="#007BA7" fillOpacity="0.35" stroke="#007BA7" strokeWidth="1" />
              {/* Front & Rear Axle Cross-beams */}
              <rect x="28" y="46" width="344" height="10" rx="3" fill="#007BA7" fillOpacity="0.25" stroke="#007BA7" strokeWidth="1" />
              <rect x="28" y="224" width="344" height="10" rx="3" fill="#007BA7" fillOpacity="0.25" stroke="#007BA7" strokeWidth="1" />
              {/* Center cross-brace */}
              <line x1="200" y1="14" x2="200" y2="266" stroke="#FF2D92" strokeWidth="1" strokeDasharray="5 4" opacity="0.55" />
              <line x1="20" y1="140" x2="380" y2="140" stroke="#FF2D92" strokeWidth="1" strokeDasharray="5 4" opacity="0.55" />
              {/* Diagonal basement bracing */}
              <line x1="77" y1="56" x2="323" y2="224" stroke="#007BA7" strokeWidth="0.8" strokeDasharray="3 4" opacity="0.35" />
              <line x1="323" y1="56" x2="77" y2="224" stroke="#007BA7" strokeWidth="0.8" strokeDasharray="3 4" opacity="0.35" />
            </svg>

            {/* Live Center of Gravity Crosshair on the Basement */}
            <motion.div
              animate={{ left: `${cogLeftPct}%`, top: `${cogTopPct}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
            >
              <div className="w-7 h-7 rounded-full border-2 border-[#FF2D92] bg-[#FF2D92]/20 flex items-center justify-center shadow-[0_0_16px_rgba(255,45,146,0.75)]">
                <div className="w-2 h-2 rounded-full bg-[#FF2D92]" />
              </div>
              <span className="mt-1 px-1.5 py-0.5 rounded bg-[#0A0A0A]/90 border border-[#FF2D92]/50 text-[8px] font-mono font-bold text-[#FF2D92] whitespace-nowrap">
                CoG
              </span>
            </motion.div>

            {/* 4 Corner Load Cell Mounts on the Basement */}
            <div className="relative z-10 grid grid-cols-2 gap-4 sm:gap-6">
              {corners.map((cell) => {
                const color = getStatusColor(cell.status);
                const pct = Math.min(100, Math.max(0, (cell.weight / cell.maxWeight) * 100));
                const share = totalWeight > 0 ? ((cell.weight / totalWeight) * 100).toFixed(1) : '0.0';

                return (
                  <div
                    key={cell.id}
                    className="rounded-xl p-3.5 bg-[#111116]/92 backdrop-blur-md border-2 transition-all"
                    style={{
                      borderColor: `${color}75`,
                      boxShadow: `0 0 18px ${color}22`,
                    }}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#0A0A0A] border border-[#007BA7]/50 text-[10px] font-mono font-bold text-[#7ecce8]">
                        {cell.code} MOUNT
                      </span>
                      <span
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase"
                        style={{ background: `${color}22`, color }}
                      >
                        {cell.status}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-white">{cell.label}</div>
                    <div className="text-xl sm:text-2xl font-extrabold font-mono mt-0.5" style={{ color }}>
                      {cell.weight.toLocaleString()}
                      <span className="text-[11px] font-normal text-slate-400 ml-1">kg</span>
                    </div>

                    <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, background: color }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-1">
                      <span>Share: {share}%</span>
                      <span>{pct.toFixed(0)}% cap</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center text-[10px] font-mono font-bold tracking-[0.2em] text-[#FF2D92] mt-2">
            ▼ REAR AXLE / TAILGATE ▼
          </div>

          {/* Left/Right & Front/Rear Distribution Summary Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-[var(--border)]">
            <div>
              <div className="flex justify-between text-[10px] font-mono mb-1">
                <span className="text-[#7ecce8]">LEFT: {leftPct.toFixed(1)}% ({leftSide.toLocaleString()} kg)</span>
                <span className="text-[#ff8ac4]">RIGHT: {rightPct.toFixed(1)}% ({rightSide.toLocaleString()} kg)</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--muted)] overflow-hidden flex">
                <div className="h-full bg-[#007BA7] transition-all duration-500" style={{ width: `${leftPct}%` }} />
                <div className="h-full bg-[#FF2D92] transition-all duration-500" style={{ width: `${rightPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-mono mb-1">
                <span className="text-[#7ecce8]">FRONT: {frontPct.toFixed(1)}% ({frontAxle.toLocaleString()} kg)</span>
                <span className="text-[#ff8ac4]">REAR: {rearPct.toFixed(1)}% ({rearAxle.toLocaleString()} kg)</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--muted)] overflow-hidden flex">
                <div className="h-full bg-[#007BA7] transition-all duration-500" style={{ width: `${frontPct}%` }} />
                <div className="h-full bg-[#FF2D92] transition-all duration-500" style={{ width: `${rearPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Real-Time Weight Distribution Showcase Table */}
        <div className="xl:col-span-6 cs-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Scale size={16} className="text-[#FF2D92]" />
                <div>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Real-Time Weight Distribution Table</h3>
                  <p className="text-[11px] text-[var(--muted-foreground)]">Live 4-corner load cell matrix &amp; axle balance</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--muted)] border border-[var(--border)] text-[11px] font-mono">
                {heavySide === 'left' ? <ArrowLeft size={12} className="text-[#007BA7]" /> : heavySide === 'right' ? <ArrowRight size={12} className="text-[#FF2D92]" /> : null}
                <span>Imbalance:</span>
                <span className="font-bold" style={{ color: lateralImbalance > 15 ? '#FF2D92' : lateralImbalance > 8 ? '#f59e0b' : '#22c55e' }}>
                  {lateralImbalance.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--muted)] text-[10px] font-mono uppercase text-[var(--muted-foreground)] border-b border-[var(--border)]">
                    <th className="text-left py-2.5 px-3">Cell</th>
                    <th className="text-left py-2.5 px-3">Basement Placement</th>
                    <th className="text-right py-2.5 px-3">Weight (kg)</th>
                    <th className="text-right py-2.5 px-3">Share (%)</th>
                    <th className="text-center py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {corners.map((cell) => {
                    const color = getStatusColor(cell.status);
                    const share = totalWeight > 0 ? ((cell.weight / totalWeight) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={cell.id} className="border-b border-[var(--border)]/50 hover:bg-[var(--muted)]/50 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-[#007BA7]">{cell.code}</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[var(--foreground)]">{cell.label}</div>
                          <div className="text-[10px] text-[var(--muted-foreground)]">{cell.mount}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-sm" style={{ color }}>
                          {cell.weight.toLocaleString()} kg
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[var(--foreground)]">{share}%</td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className="inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase"
                            style={{ background: `${color}20`, color }}
                          >
                            {cell.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-[var(--muted)]/60 border-t border-[var(--border)] font-mono text-[11px]">
                    <td className="py-2.5 px-3 font-bold text-[#7ecce8]" colSpan={2}>
                      Front Axle Total (FL + FR)
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#7ecce8]">{frontAxle.toLocaleString()} kg</td>
                    <td className="py-2.5 px-3 text-right font-bold">{frontPct.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-center text-[10px] text-[var(--muted-foreground)]">AXLE 1</td>
                  </tr>
                  <tr className="bg-[var(--muted)]/60 border-t border-[var(--border)]/60 font-mono text-[11px]">
                    <td className="py-2.5 px-3 font-bold text-[#ff8ac4]" colSpan={2}>
                      Rear Axle Total (RL + RR)
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#ff8ac4]">{rearAxle.toLocaleString()} kg</td>
                    <td className="py-2.5 px-3 text-right font-bold">{rearPct.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-center text-[10px] text-[var(--muted-foreground)]">AXLE 2</td>
                  </tr>
                  <tr className="bg-gradient-to-r from-[#007BA7]/20 to-[#FF2D92]/20 border-t-2 border-[#007BA7]/45 font-mono text-xs">
                    <td className="py-3 px-3 font-extrabold text-[var(--foreground)]" colSpan={2}>
                      GROSS BASEMENT LOAD (4 CELLS)
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-[var(--foreground)]">
                      {totalWeight.toLocaleString()} kg
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#FF2D92]">100%</td>
                    <td className="py-3 px-3 text-center text-[10px] font-bold text-[#7ecce8]">
                      {(totalWeight / 1000).toFixed(2)} t
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted-foreground)] font-mono">
              <span>Dashboard-Synced ESP32 JSON Format</span>
              <span className="text-[#007BA7] font-semibold">Source: {activeSourceLabel}</span>
            </div>
            <pre className="p-3 rounded-xl bg-[#0A0A0A] border border-[#007BA7]/40 text-[10px] font-mono text-[#7ecce8] overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    frontLeft: flWeight,
    frontRight: frWeight,
    rearLeft: rlWeight,
    rearRight: rrWeight,
    frontAxleWeight: frontAxle,
    rearAxleWeight: rearAxle,
    totalWeight,
    loadCells: corners.map((c) => ({
      id: c.id,
      label: c.label,
      weight: c.weight,
      status: c.status,
    })),
  },
  null,
  2
)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
