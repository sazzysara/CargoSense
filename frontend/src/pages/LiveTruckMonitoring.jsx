import { Gauge, AlertTriangle, MapPin, Activity, Weight } from 'lucide-react';
import { useSimStore } from '../stores/appStore';
import Header from '../components/layout/Header';
import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts';
import { getVehicleMedia } from '../data/fleetMedia';
import LorryImbalancePhoto from '../components/LorryImbalancePhoto';

function StatusDot({ ok, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${ok ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
      <span className="text-[12px] text-[var(--muted-foreground)]">{label}</span>
    </div>
  );
}

function Gauge3({ value, max, label, unit, color }) {
  const pct = Math.min(value / max, 1);
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 80 60" className="w-24 h-18">
        <path d="M10 55 A 35 35 0 1 1 70 55" fill="none" stroke="var(--muted)" strokeWidth="8" strokeLinecap="round" />
        <path d="M10 55 A 35 35 0 1 1 70 55" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${pct * 110} 110`} />
        <text x="40" y="45" textAnchor="middle" fontSize="13" fontWeight="bold" fill={color} fontFamily="monospace">
          {Math.round(value)}
        </text>
        <text x="40" y="55" textAnchor="middle" fontSize="8" fill="var(--chart-tick)" fontFamily="monospace">
          {unit}
        </text>
      </svg>
      <span className="text-[11px] font-medium text-[var(--muted-foreground)] -mt-2">{label}</span>
    </div>
  );
}

const HIST_LEN = 30;
const speedHistory = Array(HIST_LEN).fill(0);
const riskHistory = Array(HIST_LEN).fill(0);

export default function LiveTruckMonitoring() {
  const { vehicles, selectedVehicleId, selectVehicle } = useSimStore();
  const vsArr = useMemo(() => Object.values(vehicles), [vehicles]);
  const selected = vehicles[selectedVehicleId] || vsArr[0];

  if (!selected) return null;
  const { vehicle, obd, gps, imu, road, risk, loadCells } = selected;
  const media = getVehicleMedia(vehicle.id);

  speedHistory.push(vehicle.speed);
  if (speedHistory.length > HIST_LEN) speedHistory.shift();
  riskHistory.push(risk.overall);
  if (riskHistory.length > HIST_LEN) riskHistory.shift();

  const sparkData = speedHistory.map((s, i) => ({ i, speed: s, risk: riskHistory[i] }));
  const totalLoad = loadCells.reduce((s, c) => s + c.weight, 0);
  const riskColor = risk.level === 'critical' ? '#ef4444' : risk.level === 'warning' ? '#f59e0b' : '#22c55e';

  return (
    <div className="flex flex-col h-full">
      <Header title="Live Truck Monitoring" subtitle="Real-time commercial lorry telemetry — 1s refresh" />
      <div className="flex-1 overflow-y-auto p-5">
        <div className="flex gap-4 flex-col xl:flex-row">
          <div className="xl:w-64 shrink-0">
            <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-2.5 tracking-wider">SELECT LORRY ({vsArr.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
              {vsArr.map((vs) => {
                const vMedia = getVehicleMedia(vs.vehicle.id);
                const vRiskColor = vs.risk.level === 'critical' ? '#ef4444' : vs.risk.level === 'warning' ? '#f59e0b' : '#22c55e';
                const isSel = vs.vehicle.id === selectedVehicleId;
                return (
                  <button
                    key={vs.vehicle.id}
                    onClick={() => selectVehicle(vs.vehicle.id)}
                    className={`w-full p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      isSel
                        ? 'border-[var(--primary)] bg-[var(--sand-glow)] shadow-md'
                        : 'border-[var(--border)] bg-[var(--card)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border border-[var(--border)]">
                      <LorryImbalancePhoto
                        src={vMedia.image}
                        alt={vs.vehicle.model}
                        loadCells={vs.loadCells}
                        roll={vs.imu.roll}
                        compact
                        className="w-full h-full"
                      />
                      <div
                        className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
                          vs.vehicle.status === 'online' ? 'bg-emerald-400' : vs.vehicle.status === 'idle' ? 'bg-amber-400' : 'bg-red-400'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-mono text-[var(--foreground)] font-bold truncate">{vs.vehicle.plateNumber}</div>
                      <div className="text-[10px] text-[var(--muted-foreground)] truncate">{vs.vehicle.driver}</div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[10px] font-mono text-[var(--primary)]">{vs.vehicle.speed} km/h</span>
                        <span className="text-[10px] font-mono font-semibold" style={{ color: vRiskColor }}>
                          {vs.risk.overall}% risk
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 space-y-4 min-w-0">
            <div className="cs-card p-0 overflow-hidden relative">
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-5 relative min-h-[225px] overflow-hidden">
                  <LorryImbalancePhoto
                    src={media.image}
                    alt={`${vehicle.model} ${vehicle.plateNumber}`}
                    loadCells={loadCells}
                    roll={imu.roll}
                    className="absolute inset-0 w-full h-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0A0A0A]/80 backdrop-blur-md border border-[#007BA7]/40 text-[10px] font-mono text-white">
                    {media.specBadge}
                  </div>
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white pointer-events-none">
                    <div>
                      <div className="text-[10px] font-mono text-[#7ecce8]">{media.axles}</div>
                      <div className="text-xs font-medium text-slate-200">{media.caption}</div>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-[#0A0A0A]/85 backdrop-blur-md border border-[#FF2D92]/45 font-mono text-xs font-bold text-[#FF2D92]">
                      {vehicle.speed} km/h
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-[var(--foreground)] font-mono">{vehicle.plateNumber}</h2>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                            vehicle.status === 'online' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {vehicle.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--foreground)] mt-0.5">{vehicle.model}</p>
                      <p className="text-[12px] text-[var(--muted-foreground)]">
                        Driver: {vehicle.driver} · Cargo: {vehicle.cargo || 'General Freight'}
                      </p>
                    </div>
                    <div
                      className="px-3 py-1.5 rounded-xl text-xs font-bold font-mono border"
                      style={{ background: `${riskColor}18`, color: riskColor, borderColor: `${riskColor}45` }}
                    >
                      {risk.level.toUpperCase()} · {risk.overall}% RISK
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                    {[
                      { label: 'GPS Position', value: `${gps.lat.toFixed(3)}, ${gps.lng.toFixed(3)}`, icon: MapPin },
                      { label: 'Total Load', value: `${(totalLoad / 1000).toFixed(1)}t / ${media.maxCapacity}`, icon: Weight },
                      {
                        label: 'Heading',
                        value: `${Math.round(gps.heading)}° ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(gps.heading / 45) % 8]}`,
                        icon: Activity,
                      },
                      { label: 'Odometer', value: `${vehicle.odometer.toLocaleString()} km`, icon: Gauge },
                    ].map((m) => (
                      <div key={m.label} className="p-2.5 rounded-xl bg-[var(--muted)] border border-[var(--border)]/60">
                        <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] mb-0.5">
                          <m.icon size={11} className="text-[var(--primary)] shrink-0" />
                          {m.label}
                        </div>
                        <div className="text-[11px] text-[var(--foreground)] font-mono font-semibold truncate">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="cs-card flex flex-col items-center py-4">
                <Gauge3 value={vehicle.speed} max={120} label="Speed" unit="km/h" color="#007BA7" />
              </div>
              <div className="cs-card flex flex-col items-center py-4">
                <Gauge3 value={obd.rpm} max={3000} label="Engine RPM" unit="rpm" color="#FF2D92" />
              </div>
              <div className="cs-card flex flex-col items-center py-4">
                <Gauge3 value={obd.engineTemp} max={120} label="Engine Temp" unit="°C" color={obd.engineTemp > 100 ? '#ef4444' : '#f59e0b'} />
              </div>
              <div className="cs-card flex flex-col items-center py-4">
                <Gauge3 value={obd.fuelLevel} max={100} label="Fuel Level" unit="%" color="#22c55e" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="cs-card">
                <h4 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">SYSTEM STATUS</h4>
                <div className="space-y-2">
                  <StatusDot ok={vehicle.status === 'online'} label="Engine Running" />
                  <StatusDot ok={gps.fix} label="GPS Lock" />
                  <StatusDot ok={vehicle.battery > 12} label="Battery OK" />
                  <StatusDot ok={obd.dtcCodes.length === 0} label="No Fault Codes" />
                  <StatusDot ok={obd.engineTemp < 100} label="Temp Normal" />
                  <StatusDot ok={vehicle.speed <= road.speedLimit + 10} label="Speed Compliant" />
                </div>
              </div>

              <div className="cs-card">
                <h4 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">ELECTRICAL</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--muted-foreground)]">Battery</span>
                      <span className="font-mono text-[var(--foreground)]">{obd.batteryVoltage.toFixed(2)}V</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{ width: `${((obd.batteryVoltage - 11) / 4) * 100}%`, background: '#22c55e' }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--muted-foreground)]">Throttle</span>
                      <span className="font-mono text-[var(--foreground)]">{Math.round(obd.throttlePosition)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{ width: `${obd.throttlePosition}%`, background: '#007BA7' }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-[var(--muted-foreground)]">MAF Rate</span>
                      <span className="font-mono text-[var(--foreground)]">{obd.mafRate.toFixed(1)} g/s</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{ width: `${(obd.mafRate / 30) * 100}%`, background: '#FF2D92' }} />
                    </div>
                  </div>
                </div>
                {obd.dtcCodes.length > 0 && (
                  <div className="mt-3 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="text-[10px] font-mono text-red-500">DTC: {obd.dtcCodes.join(', ')}</div>
                  </div>
                )}
              </div>

              <div className="cs-card">
                <h4 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">GPS TELEMETRY</h4>
                <div className="space-y-2">
                  {[
                    { k: 'Latitude', v: gps.lat.toFixed(6) },
                    { k: 'Longitude', v: gps.lng.toFixed(6) },
                    { k: 'Speed', v: `${gps.speed.toFixed(1)} km/h` },
                    { k: 'Elevation', v: `${gps.elevation.toFixed(0)} m` },
                    { k: 'Heading', v: `${gps.heading.toFixed(1)}°` },
                    { k: 'Satellites', v: `${gps.satellites}` },
                    { k: 'Accuracy', v: `±${gps.accuracy.toFixed(1)} m` },
                  ].map(({ k, v }) => (
                    <div key={k} className="flex justify-between text-[11px]">
                      <span className="text-[var(--muted-foreground)]">{k}</span>
                      <span className="font-mono text-[var(--foreground)]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="cs-card">
                <h4 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-2">SPEED HISTORY (30s)</h4>
                <ResponsiveContainer width="100%" height={85}>
                  <LineChart data={sparkData}>
                    <Line type="monotone" dataKey="speed" stroke="#007BA7" dot={false} strokeWidth={2.2} />
                    <Tooltip contentStyle={{ display: 'none' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="cs-card">
                <h4 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-2">RISK HISTORY (30s)</h4>
                <ResponsiveContainer width="100%" height={85}>
                  <LineChart data={sparkData}>
                    <Line type="monotone" dataKey="risk" stroke={riskColor} dot={false} strokeWidth={2.2} />
                    <Tooltip contentStyle={{ display: 'none' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {risk.factors.length > 0 && (
              <div className="cs-card border-red-500/30 bg-red-500/10">
                <h4 className="text-[11px] font-mono font-bold text-red-500 mb-2">⚠ RISK FACTORS</h4>
                <div className="space-y-1.5">
                  {risk.factors.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-[12px] text-[var(--foreground)]">
                      <AlertTriangle size={13} className="text-red-500 shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t border-red-500/20 text-[11px] font-mono text-amber-500 font-semibold">
                  Recommended speed: {risk.recommendedSpeed} km/h
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
