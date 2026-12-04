import { Scale, AlertTriangle, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTwinStore } from '../../../store/useTwinStore';
import {
  computeWeightDistribution,
  formatMetric,
} from '../../../utils/weightUtils';

export default function WeightDistribution() {
  const telemetry = useTwinStore((s) => s.telemetry);
  const limits = useTwinStore((s) => s.limits);
  const history = useTwinStore((s) => s.history);

  const dist = computeWeightDistribution(telemetry, limits);

  return (
    <section className="hud-panel flex flex-col">
      <div className="hud-panel-header">
        <span className="flex items-center gap-2">
          <Scale className="w-3.5 h-3.5 text-cyan-400" />
          Axle Weight Distribution
        </span>
        {dist.overloadStatus === 'overload' ? (
          <span className="flex items-center gap-1 text-[10px] text-rose-400 font-semibold">
            <AlertTriangle className="w-3 h-3" />
            OVERLOAD
          </span>
        ) : dist.overloadStatus === 'nominal' ? (
          <span className="text-[10px] text-emerald-400 font-semibold">
            WITHIN LIMITS
          </span>
        ) : (
          <span className="text-[10px] text-[var(--text-muted)]">
            LIMITS UNCONFIGURED
          </span>
        )}
      </div>

      <div className="p-3 space-y-3">
        {/* Overload Alerts (only if verified limits are configured) */}
        {dist.overloadReasons.length > 0 && (
          <div className="p-2 rounded border border-rose-500/50 bg-rose-500/15 text-[11px] text-rose-200 space-y-0.5">
            {dist.overloadReasons.map((reason) => (
              <div key={reason} className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>{reason}</span>
              </div>
            ))}
          </div>
        )}

        {/* Total & Axle Breakdown */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded bg-black/50 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">
              Total
            </span>
            <span className="text-sm font-bold hud-mono text-[var(--cyan-primary)]">
              {formatMetric(dist.total, 'kg')}
            </span>
          </div>
          <div className="p-2 rounded bg-black/50 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">
              Front Axle
            </span>
            <span className="text-sm font-bold hud-mono text-sky-300">
              {formatMetric(dist.front, 'kg')}
            </span>
            <span className="text-[10px] hud-mono text-[var(--text-secondary)] block">
              {dist.frontPct != null ? `${dist.frontPct}%` : 'N/A'}
            </span>
          </div>
          <div className="p-2 rounded bg-black/50 border border-[var(--border-subtle)]">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">
              Rear Axle
            </span>
            <span className="text-sm font-bold hud-mono text-emerald-300">
              {formatMetric(dist.rear, 'kg')}
            </span>
            <span className="text-[10px] hud-mono text-[var(--text-secondary)] block">
              {dist.rearPct != null ? `${dist.rearPct}%` : 'N/A'}
            </span>
          </div>
        </div>

        {/* 4-Corner Load Cell Real-Time Table (ID 1..4) */}
        <div className="rounded border border-[var(--border-subtle)] bg-black/50 overflow-hidden">
          <table className="w-full text-[11px] hud-mono">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[9px] text-[var(--text-muted)] uppercase">
                <th className="text-left py-1.5 px-2">Load Cell</th>
                <th className="text-right py-1.5 px-2">Weight</th>
                <th className="text-right py-1.5 px-2">State</th>
                <th className="text-right py-1.5 px-2">Share</th>
              </tr>
            </thead>
            <tbody>
              {[
                { id: 1, label: 'Front-Left (ID 1)', val: telemetry.frontLeft, meta: telemetry.cellStatus?.[1] },
                { id: 2, label: 'Front-Right (ID 2)', val: telemetry.frontRight, meta: telemetry.cellStatus?.[2] },
                { id: 3, label: 'Back-Left (ID 3)', val: telemetry.rearLeft, meta: telemetry.cellStatus?.[3] },
                { id: 4, label: 'Back-Right (ID 4)', val: telemetry.rearRight, meta: telemetry.cellStatus?.[4] },
              ].map((cell) => {
                const share =
                  cell.val != null && dist.total > 0
                    ? ((cell.val / dist.total) * 100).toFixed(1)
                    : null;
                const okFlag = cell.meta?.ok;
                const stableFlag = cell.meta?.stable;
                return (
                  <tr key={cell.id} className="border-b border-[var(--border-subtle)]/40 last:border-0">
                    <td className="py-1.5 px-2 text-[var(--text-secondary)]">{cell.label}</td>
                    <td className="py-1.5 px-2 text-right font-semibold text-[var(--cyan-primary)]">
                      {formatMetric(cell.val, 'kg')}
                    </td>
                    <td className="py-1.5 px-2 text-right">
                      {cell.meta ? (
                        <span className="inline-flex items-center gap-1 text-[9px]">
                          <span className={okFlag ? 'text-emerald-400' : 'text-rose-400'}>
                            {okFlag ? 'OK' : 'FAULT'}
                          </span>
                          <span className="text-[var(--text-muted)]">/</span>
                          <span className={stableFlag ? 'text-cyan-300' : 'text-amber-300'}>
                            {stableFlag ? 'STABLE' : 'UNSTABLE'}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[9px] text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-right text-[var(--text-muted)]">
                      {share != null ? `${share}%` : 'N/A'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Dynamic Distribution Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-[var(--text-secondary)] hud-mono">
            <span>
              FRONT {dist.frontPct != null ? `${dist.frontPct}%` : 'N/A'}
            </span>
            <span>
              REAR {dist.rearPct != null ? `${dist.rearPct}%` : 'N/A'}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-900 border border-[var(--border-subtle)] overflow-hidden flex">
            {dist.frontPct != null && dist.rearPct != null ? (
              <>
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-sky-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, dist.frontPct)}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                  style={{ width: `${Math.min(100, dist.rearPct)}%` }}
                />
              </>
            ) : (
              <div className="w-full h-full bg-slate-800/70" />
            )}
          </div>
        </div>

        {/* Historical / Live Trend Chart */}
        <div className="h-32 w-full pt-1">
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history}
                margin={{ top: 4, right: 6, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="frontFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00e5ff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="rearFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ff9d" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00ff9d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(0, 229, 255, 0.08)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: '#527388', fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#527388', fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#030b14',
                    border: '1px solid rgba(0,229,255,0.35)',
                    borderRadius: '6px',
                    fontSize: '11px',
                    color: '#e6f7ff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="frontAxleWeight"
                  name="Front (kg)"
                  stroke="#00e5ff"
                  fill="url(#frontFill)"
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="rearAxleWeight"
                  name="Rear (kg)"
                  stroke="#00ff9d"
                  fill="url(#rearFill)"
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full rounded border border-dashed border-[var(--border-subtle)] flex items-center justify-center text-[11px] text-[var(--text-muted)]">
              Waiting for axle load frames to plot trend...
            </div>
          )}
        </div>

        {/* Engineering Caveat */}
        <div className="flex items-start gap-1.5 text-[10px] text-[var(--text-muted)] leading-snug">
          <Info className="w-3.5 h-3.5 text-cyan-500/70 shrink-0 mt-0.5" />
          <span>
            Axle loads reflect vertical axle measurements only and do not
            represent a full 2D cargo bed load distribution map.
          </span>
        </div>
      </div>
    </section>
  );
}
