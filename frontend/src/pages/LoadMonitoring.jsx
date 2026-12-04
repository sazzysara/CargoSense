import { motion } from 'framer-motion';
import { useSimStore } from '../stores/appStore';
import Header from '../components/layout/Header';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react';
import { getVehicleMedia } from '../data/fleetMedia';
import LorryImbalancePhoto from '../components/LorryImbalancePhoto';
import LoadCellBasementShowcase from '../components/LoadCellBasementShowcase';

function LoadCell({ label, weight, maxWeight, percentage, status, position }) {
  const color = status === 'critical' ? '#ef4444' : status === 'warning' ? '#f59e0b' : '#22c55e';
  return (
    <motion.div
      animate={{ borderColor: `${color}40` }}
      className="cs-card border-2 relative overflow-hidden"
      style={{ borderColor: `${color}40` }}
    >
      <div className="absolute inset-0 opacity-5" style={{ background: `radial-gradient(circle, ${color}, transparent)` }} />
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="text-[11px] text-[var(--muted-foreground)] font-mono">{position.toUpperCase()}</div>
            <div className="text-sm font-semibold text-[var(--foreground)]">{label}</div>
          </div>
          <div className="px-2 py-0.5 rounded-full text-[10px] font-mono" style={{ background: `${color}20`, color }}>
            {status.toUpperCase()}
          </div>
        </div>
        <div className="text-3xl font-bold font-mono mb-1" style={{ color }}>
          {weight.toLocaleString()}
          <span className="text-sm ml-1 font-normal text-[var(--muted-foreground)]">kg</span>
        </div>
        <div className="text-[11px] text-[var(--muted-foreground)] mb-3">
          {percentage.toFixed(1)}% of {(maxWeight / 1000).toFixed(0)}t limit
        </div>
        <div className="progress-bar h-3">
          <motion.div
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5 }}
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
          />
        </div>
        <div className="flex justify-between text-[9px] text-[var(--muted-foreground)] font-mono mt-1">
          <span>0</span>
          <span>{(maxWeight / 1000).toFixed(0)}t</span>
        </div>
      </div>
    </motion.div>
  );
}

function zoneColor(weight, maxWeight, imbalance, isHeavySide) {
  const pct = (weight / maxWeight) * 100;
  if (pct > 90 || (imbalance > 15 && isHeavySide)) return '#ef4444';
  if (pct > 75 || (imbalance > 8 && isHeavySide)) return '#f59e0b';
  return '#22c55e';
}

const HIST_LEN = 60;
const weightHist = { fl: [], fr: [], rl: [], rr: [] };

export default function LoadMonitoring() {
  const { vehicles, selectedVehicleId } = useSimStore();
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  if (!vs) return null;

  const { loadCells, risk, imu } = vs;
  const totalWeight = loadCells.reduce((s, c) => s + c.weight, 0);
  const maxTotal = loadCells.reduce((s, c) => s + c.maxWeight, 0);
  const totalPct = (totalWeight / maxTotal) * 100;

  loadCells.forEach((c) => {
    if (!weightHist[c.id]) weightHist[c.id] = [];
    weightHist[c.id].push(c.weight);
    if (weightHist[c.id].length > HIST_LEN) weightHist[c.id].shift();
  });

  const trendData = Array.from({ length: HIST_LEN }, (_, i) => ({
    i,
    fl: weightHist.fl[i] || 0,
    fr: weightHist.fr[i] || 0,
    rl: weightHist.rl[i] || 0,
    rr: weightHist.rr[i] || 0,
  }));

  const flW = loadCells[0]?.weight || 0;
  const frW = loadCells[1]?.weight || 0;
  const rlW = loadCells[2]?.weight || 0;
  const rrW = loadCells[3]?.weight || 0;
  const frontTotal = flW + frW;
  const rearTotal = rlW + rrW;
  const leftTotal = flW + rlW;
  const rightTotal = frW + rrW;
  const cogX = (rightTotal / (leftTotal + rightTotal)) * 100;
  const cogY = (rearTotal / (frontTotal + rearTotal)) * 100;

  const imbalance = (Math.abs(leftTotal - rightTotal) / (leftTotal + rightTotal)) * 100;
  const heavySide = leftTotal >= rightTotal ? 'left' : 'right';
  const shiftPx = ((rightTotal - leftTotal) / (leftTotal + rightTotal)) * 28;
  const rollAngle = Math.max(-22, Math.min(22, imu.roll + (heavySide === 'left' ? -imbalance * 0.25 : imbalance * 0.25)));

  const flCol = zoneColor(flW, 12000, imbalance, heavySide === 'left');
  const frCol = zoneColor(frW, 12000, imbalance, heavySide === 'right');
  const rlCol = zoneColor(rlW, 12000, imbalance, heavySide === 'left');
  const rrCol = zoneColor(rrW, 12000, imbalance, heavySide === 'right');

  return (
    <div className="flex flex-col h-full">
      <Header title="Load Monitoring" subtitle="Open-bed load cell array — live cargo shift & balance visibility" />
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="cs-card p-0 overflow-hidden flex flex-col sm:flex-row items-stretch">
          <div className="sm:w-72 h-40 sm:h-auto relative shrink-0 overflow-hidden">
            <LorryImbalancePhoto
              src={getVehicleMedia(vs.vehicle.id).image}
              alt={vs.vehicle.plateNumber}
              loadCells={loadCells}
              roll={imu.roll}
              className="w-full h-full"
            />
          </div>
          <div className="p-4 flex-1 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono text-[var(--primary)] font-semibold">AXLE LOAD ARRAY · {vs.vehicle.plateNumber}</div>
              <div className="text-base font-bold text-[var(--foreground)]">
                {vs.vehicle.model} — {vs.vehicle.cargo || 'Cargo Freight'}
              </div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {getVehicleMedia(vs.vehicle.id).axles} · Driver: {vs.vehicle.driver}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {imbalance > 8 && (
                <div
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs font-bold ${
                    imbalance > 15 ? 'bg-red-500/15 border-red-500/40 text-red-400' : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  }`}
                >
                  {heavySide === 'left' ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                  {heavySide === 'left' ? 'Left heavy' : 'Right heavy'} {imbalance.toFixed(1)}%
                </div>
              )}
              <div className="px-3 py-1.5 rounded-xl bg-[var(--muted)] border border-[var(--border)] font-mono text-xs">
                IMBALANCE:{' '}
                <span className="font-bold" style={{ color: imbalance > 15 ? '#ef4444' : imbalance > 8 ? '#f59e0b' : '#22c55e' }}>
                  {imbalance.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ESP32 10.195.254.89 4-Load-Cell Basement Showcase & Real-Time Weight Distribution Table */}
        <LoadCellBasementShowcase simLoadCells={loadCells} vehiclePlate={vs.vehicle.plateNumber} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Load', value: `${(totalWeight / 1000).toFixed(2)}t`, color: totalPct > 90 ? '#ef4444' : '#22c55e', sub: `${totalPct.toFixed(1)}% capacity` },
            { label: 'Remaining Capacity', value: `${((maxTotal - totalWeight) / 1000).toFixed(2)}t`, color: '#A4B5C4', sub: 'Available' },
            {
              label: 'Side Imbalance',
              value: `${imbalance.toFixed(1)}%`,
              color: imbalance > 15 ? '#ef4444' : imbalance > 8 ? '#f59e0b' : '#22c55e',
              sub: imbalance > 15 ? '⚠ Redistribute cargo' : imbalance > 8 ? '⚠ Slight shift' : 'Balanced',
            },
            {
              label: 'Rollover Risk',
              value: `${risk.rollover}%`,
              color: risk.rollover > 70 ? '#ef4444' : risk.rollover > 40 ? '#f59e0b' : '#22c55e',
              sub: risk.level.toUpperCase(),
            },
          ].map((s) => (
            <div key={s.label} className="cs-card">
              <div className="text-[10px] text-[var(--muted-foreground)] mb-1">{s.label}</div>
              <div className="text-2xl font-bold font-mono" style={{ color: s.color }}>
                {s.value}
              </div>
              <div className="text-[10px] mt-1" style={{ color: s.color }}>
                {s.sub}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">LOAD CELL READINGS</h3>
            <div className="grid grid-cols-2 gap-3">
              {loadCells.map((cell) => (
                <LoadCell key={cell.id} {...cell} position={cell.id} />
              ))}
            </div>
          </div>

          <div className="cs-card flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-mono text-[var(--muted-foreground)]">OPEN-CARGO BED · LIVE SHIFT &amp; TILT</h3>
              {imbalance > 8 && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    imbalance > 15 ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {heavySide === 'left' ? '← Left heavy' : '→ Right heavy'} {imbalance.toFixed(1)}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-8 relative bg-[var(--muted)] rounded-xl overflow-hidden border border-[var(--border)]" style={{ height: 220 }}>
                <svg viewBox="0 0 320 220" className="w-full h-full">
                  <rect x="95" y="14" width="130" height="32" rx="8" fill="#007BA7" fillOpacity="0.32" stroke="#007BA7" strokeWidth="1.5" />
                  <text x="160" y="34" textAnchor="middle" fill="#e6f7ff" fontSize="9" fontFamily="monospace" fontWeight="bold">CAB · FRONT</text>
                  <rect x="55" y="52" width="210" height="150" rx="10" fill="rgba(10, 10, 10, 0.35)" stroke="#007BA7" strokeWidth="2" strokeDasharray="6 3" />
                  <line x1="160" y1="52" x2="160" y2="202" stroke="#FF2D92" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
                  <line x1="55" y1="127" x2="265" y2="127" stroke="#FF2D92" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />

                  <rect x="64" y="60" width="90" height="60" rx="8" fill={flCol} fillOpacity="0.2" stroke={flCol} strokeWidth="1.5" />
                  <rect x="166" y="60" width="90" height="60" rx="8" fill={frCol} fillOpacity="0.2" stroke={frCol} strokeWidth="1.5" />
                  <rect x="64" y="134" width="90" height="60" rx="8" fill={rlCol} fillOpacity="0.2" stroke={rlCol} strokeWidth="1.5" />
                  <rect x="166" y="134" width="90" height="60" rx="8" fill={rrCol} fillOpacity="0.2" stroke={rrCol} strokeWidth="1.5" />

                  {[
                    { x: 86 + shiftPx, y: 72, w: 46, h: 36, col: flCol, lbl: `FL ${(flW / 1000).toFixed(1)}t` },
                    { x: 188 + shiftPx, y: 72, w: 46, h: 36, col: frCol, lbl: `FR ${(frW / 1000).toFixed(1)}t` },
                    { x: 86 + shiftPx, y: 146, w: 46, h: 36, col: rlCol, lbl: `RL ${(rlW / 1000).toFixed(1)}t` },
                    { x: 188 + shiftPx, y: 146, w: 46, h: 36, col: rrCol, lbl: `RR ${(rrW / 1000).toFixed(1)}t` },
                  ].map((box, idx) => (
                    <g key={idx} style={{ transition: 'transform 0.5s ease' }}>
                      <rect
                        x={Math.max(66, Math.min(208, box.x))}
                        y={box.y}
                        width={box.w}
                        height={box.h}
                        rx="5"
                        fill={box.col}
                        fillOpacity="0.72"
                        stroke="#CDD5DB"
                        strokeWidth="1"
                      />
                      <text
                        x={Math.max(66, Math.min(208, box.x)) + box.w / 2}
                        y={box.y + box.h / 2 + 3}
                        textAnchor="middle"
                        fill="#0A0A0A"
                        fontSize="8.5"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {box.lbl}
                      </text>
                    </g>
                  ))}

                  <circle cx={160 + (cogX - 50) * 1.4} cy={127 + (cogY - 50) * 1.1} r="8" fill="rgba(250, 204, 21, 0.25)" stroke="#facc15" strokeWidth="2" />
                  <circle cx={160 + (cogX - 50) * 1.4} cy={127 + (cogY - 50) * 1.1} r="3" fill="#facc15" />
                </svg>
                <div className="absolute bottom-1.5 right-2.5 text-[9px] font-mono text-yellow-400">● CoG</div>
              </div>

              <div className="sm:col-span-4 bg-[var(--muted)] rounded-xl border border-[var(--border)] p-3 flex flex-col items-center justify-between" style={{ height: 220 }}>
                <div className="text-[9px] font-mono text-[var(--muted-foreground)]">REAR ROLL TILT</div>
                <svg viewBox="0 0 140 130" className="w-full h-32">
                  <line x1="12" y1="108" x2="128" y2="108" stroke="#FF2D92" strokeWidth="1.5" strokeDasharray="4 3" />
                  <g transform={`translate(70, 82) rotate(${rollAngle})`} style={{ transition: 'transform 0.45s ease' }}>
                    <rect x="-46" y="4" width="92" height="8" rx="2" fill="#007BA7" stroke="#7ecce8" strokeWidth="1" />
                    <line x1="-44" y1="4" x2="-44" y2="-38" stroke="#007BA7" strokeWidth="2" />
                    <line x1="44" y1="4" x2="44" y2="-38" stroke="#007BA7" strokeWidth="2" />
                    <rect x={-38 + shiftPx * 0.35} y="-28" width="30" height="30" rx="3" fill={flCol} fillOpacity="0.82" stroke="#ffffff" strokeWidth="1" />
                    <rect x={8 + shiftPx * 0.35} y="-28" width="30" height="30" rx="3" fill={frCol} fillOpacity="0.82" stroke="#ffffff" strokeWidth="1" />
                    <rect x="-40" y="12" width="12" height="14" rx="3" fill="#0A0A0A" stroke="#FF2D92" strokeWidth="1" />
                    <rect x="28" y="12" width="12" height="14" rx="3" fill="#0A0A0A" stroke="#FF2D92" strokeWidth="1" />
                  </g>
                </svg>
                <div className="text-center">
                  <div className="text-xs font-mono font-bold" style={{ color: Math.abs(rollAngle) > 12 ? '#ef4444' : Math.abs(rollAngle) > 6 ? '#f59e0b' : '#007BA7' }}>
                    {rollAngle.toFixed(1)}° TILT
                  </div>
                  <div className="text-[9px] text-[var(--muted-foreground)]">
                    L {(leftTotal / 1000).toFixed(1)}t · R {(rightTotal / 1000).toFixed(1)}t
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="text-center">
                <div className="text-[10px] text-[var(--muted-foreground)]">CoG Lateral</div>
                <div className="text-sm font-mono font-bold text-[var(--primary)]">
                  {cogX.toFixed(1)}% {cogX > 55 ? '→ Right' : cogX < 45 ? '← Left' : 'Center'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-[var(--muted-foreground)]">CoG Longitudinal</div>
                <div className="text-sm font-mono font-bold text-[var(--primary)]">
                  {cogY.toFixed(1)}% {cogY > 55 ? '↓ Rear' : cogY < 45 ? '↑ Front' : 'Balanced'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="cs-card">
          <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">Weight Trend — Last 60 Seconds</h3>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={trendData}>
              <defs>
                {[
                  ['fl', '#FF2D92'],
                  ['fr', '#f59e0b'],
                  ['rl', '#22c55e'],
                  ['rr', '#007BA7'],
                ].map(([k, c]) => (
                  <linearGradient key={k} id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={c} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={c} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <XAxis dataKey="i" hide />
              <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} />
              <Tooltip contentStyle={{ background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--foreground)' }} />
              {[
                ['fl', '#FF2D92', 'Front Left'],
                ['fr', '#f59e0b', 'Front Right'],
                ['rl', '#22c55e', 'Rear Left'],
                ['rr', '#007BA7', 'Rear Right'],
              ].map(([k, c, n]) => (
                <Area key={k} type="monotone" dataKey={k} stroke={c} fill={`url(#grad-${k})`} strokeWidth={1.5} dot={false} name={n} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {imbalance > 8 && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`cs-card ${imbalance > 15 ? 'border-red-500/40 bg-red-500/10' : 'border-amber-500/35 bg-amber-500/10'}`}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle size={18} className={imbalance > 15 ? 'text-red-400 shrink-0 mt-0.5' : 'text-amber-400 shrink-0 mt-0.5'} />
              <div>
                <div className={`text-sm font-semibold ${imbalance > 15 ? 'text-red-400' : 'text-amber-400'}`}>
                  Cargo Imbalance Detected ({heavySide === 'left' ? '← Left heavy' : '→ Right heavy'} {imbalance.toFixed(1)}%)
                </div>
                <div className="text-[12px] text-[var(--muted-foreground)] mt-1">
                  Load imbalance of {imbalance.toFixed(1)}% detected between left and right axles.
                  {leftTotal > rightTotal
                    ? ` Move approximately ${Math.round((leftTotal - rightTotal) / 2)} kg from the left side to the right side.`
                    : ` Move approximately ${Math.round((rightTotal - leftTotal) / 2)} kg from the right side to the left side.`}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
