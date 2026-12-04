import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Cpu,
  RefreshCw,
  Wifi,
  WifiOff,
  ArrowLeft,
  ArrowRight,
  Scale,
  AlertTriangle,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { formatTime } from '../utils/formatters';
import { useThemeStore } from '../stores/appStore';

const DEFAULT_ESP32_HOST = '10.195.254.89';
const DEFAULT_ESP32_PATH = '/data';

function computeCornerStatus(cellMeta) {
  if (!cellMeta) return 'warning';
  if (cellMeta.ok === false) return 'critical';
  if (cellMeta.stable === false) return 'warning';
  return 'safe';
}

function getStatusColor(status, isLight) {
  if (status === 'critical') return isLight ? '#E11D48' : '#FF2D92';
  if (status === 'warning') return '#f59e0b';
  return isLight ? '#059669' : '#22c55e';
}

function formatKg(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'N/A';
  return Number.isInteger(val)
    ? val.toLocaleString()
    : val.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

function mapCellsById(cells) {
  const byId = new Map();
  if (Array.isArray(cells)) {
    for (const cell of cells) {
      const id = Number(cell?.id);
      if (Number.isInteger(id)) {
        byId.set(id, cell);
      }
    }
  }
  return byId;
}

export default function LoadCellBasementShowcase() {
  const { mode } = useThemeStore();
  const isLight = mode === 'light';
  const [espHost, setEspHost] = useState(DEFAULT_ESP32_HOST);
  const [espPath, setEspPath] = useState(DEFAULT_ESP32_PATH);
  const [espData, setEspData] = useState(null);
  const [espConnected, setEspConnected] = useState(false);
  const [espStale, setEspStale] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [espError, setEspError] = useState('');
  const [polling, setPolling] = useState(false);
  const inFlightRef = useRef(false);
  const hasEspDataRef = useRef(false);

  const fetchEsp32 = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await apiClient.getEsp32Data();
      if (res?.data) {
        hasEspDataRef.current = true;
        setEspData(res.data);
      }
      if (res?.connected) {
        setEspConnected(true);
        setEspStale(Boolean(res.stale));
        setLastUpdated(res.lastUpdated || res.data?.timestamp || new Date().toISOString());
        setEspError('');
      } else {
        setEspConnected(false);
        setEspStale(Boolean(res?.stale || res?.data || hasEspDataRef.current));
        if (res?.lastUpdated) setLastUpdated(res.lastUpdated);
        setEspError(res?.error || `ESP32 unreachable at http://${espHost}${espPath}`);
      }
    } catch (err) {
      setEspConnected(false);
      setEspStale(hasEspDataRef.current);
      setEspError(err.message || `Cannot reach http://${espHost}${espPath}`);
    } finally {
      inFlightRef.current = false;
    }
  }, [espHost, espPath]);

  const refreshEsp32 = async () => {
    setPolling(true);
    setEspError('');
    try {
      const normalizedPath = espPath.trim().startsWith('/')
        ? espPath.trim()
        : `/${espPath.trim() || 'data'}`;
      await apiClient.updateDeviceConfig({
        deviceHost: espHost.trim() || DEFAULT_ESP32_HOST,
        devicePort: 80,
        deviceProtocol: 'http',
        devicePath: normalizedPath,
        pollingIntervalMs: 1000,
        mockMode: false,
      });
      await fetchEsp32();
    } catch (err) {
      setEspConnected(false);
      setEspError(err.message || `Failed to reach ESP32 at http://${espHost}${espPath}`);
    } finally {
      setPolling(false);
    }
  };

  useEffect(() => {
    apiClient
      .getDeviceConfig()
      .then((res) => {
        if (res?.config) {
          if (res.config.deviceHost) setEspHost(res.config.deviceHost);
          if (res.config.devicePath) setEspPath(res.config.devicePath);
        }
      })
      .catch(() => {
        // ignore if backend offline
      });
  }, []);

  useEffect(() => {
    fetchEsp32();
    const id = setInterval(() => {
      fetchEsp32();
    }, 1000);
    return () => clearInterval(id);
  }, [fetchEsp32]);

  const hasEspReading = Boolean(espData);
  const cellsById = mapCellsById(espData?.cells);

  const cell1 = cellsById.get(1) || null;
  const cell2 = cellsById.get(2) || null;
  const cell3 = cellsById.get(3) || null;
  const cell4 = cellsById.get(4) || null;

  const flWeight = cell1?.kg ?? espData?.frontLeft ?? null;
  const frWeight = cell2?.kg ?? espData?.frontRight ?? null;
  const rlWeight = cell3?.kg ?? espData?.rearLeft ?? null;
  const rrWeight = cell4?.kg ?? espData?.rearRight ?? null;

  const flNum = typeof flWeight === 'number' && Number.isFinite(flWeight) ? flWeight : 0;
  const frNum = typeof frWeight === 'number' && Number.isFinite(frWeight) ? frWeight : 0;
  const rlNum = typeof rlWeight === 'number' && Number.isFinite(rlWeight) ? rlWeight : 0;
  const rrNum = typeof rrWeight === 'number' && Number.isFinite(rrWeight) ? rrWeight : 0;

  const corners = [
    {
      id: 'fl',
      sensorId: 1,
      code: 'FL · ID 1',
      label: 'Front-Left',
      mount: 'Basement Front-Left (ID 1)',
      weight: flWeight,
      weightNum: flNum,
      ok: cell1?.ok ?? espData?.cellStatus?.[1]?.ok ?? null,
      stable: cell1?.stable ?? espData?.cellStatus?.[1]?.stable ?? null,
      status: hasEspReading ? computeCornerStatus(cell1 || espData?.cellStatus?.[1]) : 'warning',
    },
    {
      id: 'fr',
      sensorId: 2,
      code: 'FR · ID 2',
      label: 'Front-Right',
      mount: 'Basement Front-Right (ID 2)',
      weight: frWeight,
      weightNum: frNum,
      ok: cell2?.ok ?? espData?.cellStatus?.[2]?.ok ?? null,
      stable: cell2?.stable ?? espData?.cellStatus?.[2]?.stable ?? null,
      status: hasEspReading ? computeCornerStatus(cell2 || espData?.cellStatus?.[2]) : 'warning',
    },
    {
      id: 'rl',
      sensorId: 3,
      code: 'BL · ID 3',
      label: 'Back-Left',
      mount: 'Basement Back-Left (ID 3)',
      weight: rlWeight,
      weightNum: rlNum,
      ok: cell3?.ok ?? espData?.cellStatus?.[3]?.ok ?? null,
      stable: cell3?.stable ?? espData?.cellStatus?.[3]?.stable ?? null,
      status: hasEspReading ? computeCornerStatus(cell3 || espData?.cellStatus?.[3]) : 'warning',
    },
    {
      id: 'rr',
      sensorId: 4,
      code: 'BR · ID 4',
      label: 'Back-Right',
      mount: 'Basement Back-Right (ID 4)',
      weight: rrWeight,
      weightNum: rrNum,
      ok: cell4?.ok ?? espData?.cellStatus?.[4]?.ok ?? null,
      stable: cell4?.stable ?? espData?.cellStatus?.[4]?.stable ?? null,
      status: hasEspReading ? computeCornerStatus(cell4 || espData?.cellStatus?.[4]) : 'warning',
    },
  ];

  const frontAxle = flNum + frNum;
  const rearAxle = rlNum + rrNum;
  const leftSide = flNum + rlNum;
  const rightSide = frNum + rrNum;
  const totalWeight =
    typeof espData?.total_kg === 'number'
      ? espData.total_kg
      : typeof espData?.totalWeight === 'number'
        ? espData.totalWeight
        : hasEspReading
          ? frontAxle + rearAxle
          : null;
  const totalNum = typeof totalWeight === 'number' && Number.isFinite(totalWeight) ? totalWeight : 0;

  const frontPct = totalNum > 0 ? (frontAxle / totalNum) * 100 : 0;
  const rearPct = totalNum > 0 ? (rearAxle / totalNum) * 100 : 0;
  const leftPct = totalNum > 0 ? (leftSide / totalNum) * 100 : 0;
  const rightPct = totalNum > 0 ? (rightSide / totalNum) * 100 : 0;
  const lateralImbalance = totalNum > 0 ? (Math.abs(leftSide - rightSide) / totalNum) * 100 : 0;
  const heavySide = leftSide > rightSide ? 'left' : rightSide > leftSide ? 'right' : 'balanced';

  const unitLabel = espData?.unit || 'kg';
  const deviceLabel = espData?.device || 'esp32-loadcell';
  const updatedTime = formatTime(lastUpdated || espData?.timestamp);

  return (
    <div className="space-y-4">
      {/* ESP32 Connection & Endpoint Strip */}
      <div className={`cs-card !p-4 ${isLight ? 'border-[#E8ECF3]' : 'border-[#007BA7]/40'}`}>
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-gradient-to-br from-[#2EB8AC] to-[#4F46E5]'
                  : 'bg-gradient-to-br from-[#007BA7] to-[#FF2D92]'
              }`}
            >
              <Cpu size={17} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[var(--foreground)]">ESP32 Live Load-Cell Feed</h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    espConnected
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                      : isLight
                        ? 'bg-rose-50 border-rose-200 text-rose-600'
                        : 'bg-[#FF2D92]/15 border-[#FF2D92]/50 text-[#FF2D92]'
                  }`}
                >
                  {espConnected ? (
                    <>
                      <Wifi size={11} /> CONNECTED
                    </>
                  ) : (
                    <>
                      <WifiOff size={11} /> DISCONNECTED
                    </>
                  )}
                </span>
                {espStale && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 border border-amber-500/40 text-amber-500">
                    <AlertTriangle size={10} /> STALE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-0.5 font-mono">
                http://{espHost}
                {espPath} · Device: {deviceLabel} · Unit: {unitLabel} · Updated: {updatedTime}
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
              className="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--muted)] text-xs font-mono text-[var(--foreground)] w-34 focus:outline-none focus:border-[var(--primary)]"
            />
            <input
              type="text"
              value={espPath}
              onChange={(e) => setEspPath(e.target.value)}
              placeholder="/data"
              aria-label="ESP32 Endpoint Path"
              className="h-8 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--muted)] text-xs font-mono text-[var(--foreground)] w-18 focus:outline-none focus:border-[var(--primary)]"
            />
            <button
              onClick={refreshEsp32}
              disabled={polling}
              className={`h-8 px-3 rounded-lg text-white text-xs font-semibold flex items-center gap-1.5 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60 ${
                isLight ? 'bg-[#4F46E5]' : 'bg-gradient-to-r from-[#007BA7] to-[#FF2D92]'
              }`}
            >
              <RefreshCw size={12} className={polling ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {espError && (
          <div
            className={`mt-2.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono ${
              isLight
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-[#FF2D92]/10 border-[#FF2D92]/40 text-[#ff8ac4]'
            }`}
          >
            {espError} —{' '}
            {hasEspReading
              ? `holding last received readings from ${updatedTime} (STALE).`
              : 'awaiting valid JSON from ESP32 endpoint.'}
          </div>
        )}
      </div>

      {/* ESP32 Weight & Sharing Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="cs-card !p-4">
          <div className="text-[11px] font-medium text-[var(--muted-foreground)]">Total Cargo (total_kg)</div>
          <div className={`text-xl font-bold font-mono mt-1 ${isLight ? 'text-[#4F46E5]' : 'text-[var(--foreground)]'}`}>
            {totalWeight != null ? `${formatKg(totalWeight)} ${unitLabel}` : 'N/A'}
          </div>
          <div className="text-[11px] text-[var(--muted-foreground)] font-mono mt-0.5">
            Status: {espData?.status ? String(espData.status).toUpperCase() : espConnected ? 'OK' : 'DISCONNECTED'}
          </div>
        </div>

        <div className="cs-card !p-4">
          <div className="text-[11px] font-medium text-[var(--muted-foreground)]">Front Axle Share (ID 1 + ID 2)</div>
          <div className={`text-xl font-bold font-mono mt-1 ${isLight ? 'text-[#4F46E5]' : 'text-[#7ecce8]'}`}>
            {frontPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[var(--muted-foreground)] font-mono mt-0.5">
            {formatKg(frontAxle)} {unitLabel}
          </div>
        </div>

        <div className="cs-card !p-4">
          <div className="text-[11px] font-medium text-[var(--muted-foreground)]">Back Axle Share (ID 3 + ID 4)</div>
          <div className={`text-xl font-bold font-mono mt-1 ${isLight ? 'text-[#0D9488]' : 'text-[#ff8ac4]'}`}>
            {rearPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[var(--muted-foreground)] font-mono mt-0.5">
            {formatKg(rearAxle)} {unitLabel}
          </div>
        </div>

        <div className="cs-card !p-4">
          <div className="text-[11px] font-medium text-[var(--muted-foreground)]">Left / Right Sharing</div>
          <div className="text-xl font-bold font-mono mt-1 text-[var(--foreground)]">
            {leftPct.toFixed(0)}% / {rightPct.toFixed(0)}%
          </div>
          <div className="text-[11px] text-[var(--muted-foreground)] font-mono mt-0.5">
            Imbalance: {lateralImbalance.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Equal-Height Basement Platform + Weight Distribution & Sharing Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left: 4-Load-Cell Basement Chassis Platform */}
        <div className="xl:col-span-6 cs-card !p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[var(--foreground)] tracking-wide uppercase">
                4-Load-Cell Basement Platform
              </h3>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                ID 1 (FL), ID 2 (FR), ID 3 (BL) &amp; ID 4 (BR) sensor share &amp; state
              </p>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                isLight
                  ? 'bg-[#EEF0FF] border-[#C7D2FE] text-[#4F46E5]'
                  : 'bg-[#007BA7]/20 border-[#007BA7]/45 text-[#7ecce8]'
              }`}
            >
              {espHost}{espPath}
            </span>
          </div>

          <div className="text-center text-[10px] font-mono font-bold tracking-[0.18em] text-[var(--primary)]">
            ▲ FRONT AXLE (ID 1 &amp; ID 2) ▲
          </div>

          {/* Basement Deck */}
          <div className="relative rounded-xl bg-[#0A0A0A] border-2 border-[#007BA7]/50 p-3.5 overflow-hidden">
            <svg
              viewBox="0 0 400 260"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
              preserveAspectRatio="none"
            >
              <rect x="65" y="16" width="12" height="228" rx="3" fill="#007BA7" fillOpacity="0.35" stroke="#007BA7" strokeWidth="1" />
              <rect x="323" y="16" width="12" height="228" rx="3" fill="#007BA7" fillOpacity="0.35" stroke="#007BA7" strokeWidth="1" />
              <rect x="28" y="42" width="344" height="10" rx="3" fill="#007BA7" fillOpacity="0.25" stroke="#007BA7" strokeWidth="1" />
              <rect x="28" y="208" width="344" height="10" rx="3" fill="#007BA7" fillOpacity="0.25" stroke="#007BA7" strokeWidth="1" />
              <line x1="200" y1="12" x2="200" y2="248" stroke="#FF2D92" strokeWidth="1" strokeDasharray="5 4" opacity="0.5" />
              <line x1="20" y1="130" x2="380" y2="130" stroke="#FF2D92" strokeWidth="1" strokeDasharray="5 4" opacity="0.5" />
            </svg>

            <div className="relative z-10 grid grid-cols-2 gap-3.5">
              {corners.map((cell) => {
                const color = getStatusColor(cell.status, false);
                const shareNum = totalNum > 0 ? (cell.weightNum / totalNum) * 100 : 0;

                return (
                  <div
                    key={cell.id}
                    className="rounded-xl p-3 bg-[#111116]/94 backdrop-blur-md border-2 transition-all"
                    style={{
                      borderColor: `${color}70`,
                      boxShadow: `0 0 14px ${color}1f`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="px-1.5 py-0.5 rounded bg-[#0A0A0A] border border-[#007BA7]/50 text-[10px] font-mono font-bold text-[#7ecce8]">
                        {cell.code}
                      </span>
                      <div className="flex items-center gap-1">
                        {cell.ok !== null && (
                          <span
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                              cell.ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                            }`}
                          >
                            {cell.ok ? 'OK' : 'FAULT'}
                          </span>
                        )}
                        {cell.stable !== null && (
                          <span
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                              cell.stable ? 'bg-cyan-500/20 text-cyan-300' : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {cell.stable ? 'STABLE' : 'UNSTABLE'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs font-semibold text-white">{cell.label}</div>
                    <div className="text-xl font-extrabold font-mono mt-0.5" style={{ color }}>
                      {cell.weight != null ? formatKg(cell.weight) : 'N/A'}
                      <span className="text-[11px] font-normal text-slate-400 ml-1">{unitLabel}</span>
                    </div>

                    <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, shareNum)}%`, background: color }}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-slate-300 mt-1">
                      Share: {shareNum.toFixed(1)}% of total
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center text-[10px] font-mono font-bold tracking-[0.18em] text-[#FF2D92]">
            ▼ BACK AXLE (ID 3 &amp; ID 4) ▼
          </div>

          {/* Left/Right & Front/Back Weight Sharing Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-[var(--border)]">
            <div>
              <div className="flex justify-between text-[10px] font-mono mb-1">
                <span className={isLight ? 'text-[#4F46E5] font-semibold' : 'text-[#7ecce8]'}>
                  LEFT: {leftPct.toFixed(1)}% ({formatKg(leftSide)} {unitLabel})
                </span>
                <span className={isLight ? 'text-[#0D9488] font-semibold' : 'text-[#ff8ac4]'}>
                  RIGHT: {rightPct.toFixed(1)}% ({formatKg(rightSide)} {unitLabel})
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--muted)] overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-500 ${isLight ? 'bg-[#4F46E5]' : 'bg-[#007BA7]'}`}
                  style={{ width: `${leftPct}%` }}
                />
                <div
                  className={`h-full transition-all duration-500 ${isLight ? 'bg-[#2EB8AC]' : 'bg-[#FF2D92]'}`}
                  style={{ width: `${rightPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] font-mono mb-1">
                <span className={isLight ? 'text-[#4F46E5] font-semibold' : 'text-[#7ecce8]'}>
                  FRONT: {frontPct.toFixed(1)}% ({formatKg(frontAxle)} {unitLabel})
                </span>
                <span className={isLight ? 'text-[#0D9488] font-semibold' : 'text-[#ff8ac4]'}>
                  BACK: {rearPct.toFixed(1)}% ({formatKg(rearAxle)} {unitLabel})
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--muted)] overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-500 ${isLight ? 'bg-[#4F46E5]' : 'bg-[#007BA7]'}`}
                  style={{ width: `${frontPct}%` }}
                />
                <div
                  className={`h-full transition-all duration-500 ${isLight ? 'bg-[#2EB8AC]' : 'bg-[#FF2D92]'}`}
                  style={{ width: `${rearPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real-Time Weight Distribution & Sharing Table */}
        <div className="xl:col-span-6 cs-card !p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Scale size={16} className={isLight ? 'text-[#4F46E5]' : 'text-[#FF2D92]'} />
                <div>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">
                    Real-Time Weight Distribution &amp; Sharing
                  </h3>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    Live ESP32 readings (`cells` by ID) &amp; percentage weight share
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--muted)] border border-[var(--border)] text-[11px] font-mono">
                {heavySide === 'left' ? (
                  <ArrowLeft size={12} className="text-[var(--primary)]" />
                ) : heavySide === 'right' ? (
                  <ArrowRight size={12} className="text-[#FF2D92]" />
                ) : null}
                <span>Lateral Diff:</span>
                <span
                  className="font-bold"
                  style={{
                    color: lateralImbalance > 15 ? '#E11D48' : lateralImbalance > 8 ? '#f59e0b' : '#22c55e',
                  }}
                >
                  {lateralImbalance.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--muted)] text-[10px] font-mono uppercase text-[var(--muted-foreground)] border-b border-[var(--border)]">
                    <th className="text-left py-2.5 px-3">ID</th>
                    <th className="text-left py-2.5 px-3">Load Cell</th>
                    <th className="text-right py-2.5 px-3">Weight ({unitLabel})</th>
                    <th className="text-right py-2.5 px-3">Share (%)</th>
                    <th className="text-center py-2.5 px-3">ok / stable</th>
                  </tr>
                </thead>
                <tbody>
                  {corners.map((cell) => {
                    const color = getStatusColor(cell.status, isLight);
                    const share = totalNum > 0 ? ((cell.weightNum / totalNum) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={cell.id} className="border-b border-[var(--border)]/60 hover:bg-[var(--muted)]/50 transition-colors">
                        <td className={`py-3 px-3 font-mono font-bold ${isLight ? 'text-[#4F46E5]' : 'text-[#007BA7]'}`}>
                          ID {cell.sensorId}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[var(--foreground)]">{cell.label}</div>
                          <div className="text-[10px] text-[var(--muted-foreground)]">{cell.mount}</div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-sm" style={{ color }}>
                          {cell.weight != null ? `${formatKg(cell.weight)} ${unitLabel}` : 'N/A'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-[var(--foreground)]">
                          {share}%
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                cell.ok === false
                                  ? 'bg-rose-500/15 text-rose-500'
                                  : cell.ok === true
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-slate-500/15 text-slate-400'
                              }`}
                            >
                              {cell.ok === true ? 'OK' : cell.ok === false ? 'FAULT' : '—'}
                            </span>
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                cell.stable === true
                                  ? isLight
                                    ? 'bg-[#EEF0FF] text-[#4F46E5]'
                                    : 'bg-cyan-500/20 text-cyan-300'
                                  : cell.stable === false
                                    ? 'bg-amber-500/15 text-amber-500'
                                    : 'bg-slate-500/15 text-slate-400'
                              }`}
                            >
                              {cell.stable === true ? 'STABLE' : cell.stable === false ? 'UNSTABLE' : '—'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-[var(--muted)]/60 border-t border-[var(--border)] font-mono text-[11px]">
                    <td className={`py-2.5 px-3 font-bold ${isLight ? 'text-[#4F46E5]' : 'text-[#7ecce8]'}`} colSpan={2}>
                      Front Axle Share (ID 1 + ID 2)
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${isLight ? 'text-[#4F46E5]' : 'text-[#7ecce8]'}`}>
                      {formatKg(frontAxle)} {unitLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">{frontPct.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-center text-[10px] text-[var(--muted-foreground)]">FRONT</td>
                  </tr>
                  <tr className="bg-[var(--muted)]/60 border-t border-[var(--border)]/60 font-mono text-[11px]">
                    <td className={`py-2.5 px-3 font-bold ${isLight ? 'text-[#0D9488]' : 'text-[#ff8ac4]'}`} colSpan={2}>
                      Back Axle Share (ID 3 + ID 4)
                    </td>
                    <td className={`py-2.5 px-3 text-right font-bold ${isLight ? 'text-[#0D9488]' : 'text-[#ff8ac4]'}`}>
                      {formatKg(rearAxle)} {unitLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">{rearPct.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-center text-[10px] text-[var(--muted-foreground)]">BACK</td>
                  </tr>
                  <tr
                    className={`border-t-2 font-mono text-xs ${
                      isLight
                        ? 'bg-[#EEF0FF]/75 border-[#4F46E5]/30'
                        : 'bg-gradient-to-r from-[#007BA7]/20 to-[#FF2D92]/20 border-[#007BA7]/45'
                    }`}
                  >
                    <td className="py-3 px-3 font-extrabold text-[var(--foreground)]" colSpan={2}>
                      TOTAL WEIGHT (total_kg)
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-[var(--foreground)]">
                      {totalWeight != null ? `${formatKg(totalWeight)} ${unitLabel}` : 'N/A'}
                    </td>
                    <td className={`py-3 px-3 text-right font-extrabold ${isLight ? 'text-[#4F46E5]' : 'text-[#FF2D92]'}`}>
                      {totalNum > 0 ? '100.0%' : '0.0%'}
                    </td>
                    <td className={`py-3 px-3 text-center text-[10px] font-bold ${isLight ? 'text-[#0D9488]' : 'text-[#7ecce8]'}`}>
                      {(totalNum / 1000).toFixed(3)} t
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
