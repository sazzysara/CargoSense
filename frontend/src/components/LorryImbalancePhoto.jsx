export function computeLoadImbalance(loadCells) {
  const fl = loadCells?.[0]?.weight ?? 8000;
  const fr = loadCells?.[1]?.weight ?? 8000;
  const rl = loadCells?.[2]?.weight ?? 8000;
  const rr = loadCells?.[3]?.weight ?? 8000;

  const flPct = loadCells?.[0]?.percentage ?? 66;
  const frPct = loadCells?.[1]?.percentage ?? 66;
  const rlPct = loadCells?.[2]?.percentage ?? 66;
  const rrPct = loadCells?.[3]?.percentage ?? 66;

  const leftTotal = fl + rl;
  const rightTotal = fr + rr;
  const total = leftTotal + rightTotal;
  const imbalancePct = total > 0 ? (Math.abs(leftTotal - rightTotal) / total) * 100 : 0;
  const heavySide =
    imbalancePct <= 2 ? 'balanced' : leftTotal > rightTotal ? 'left' : 'right';

  const statusColor =
    imbalancePct > 15 ? '#ef4444' : imbalancePct > 8 ? '#f59e0b' : '#22c55e';

  const zoneColor = (pct, isHeavy) => {
    if (pct > 90 || (imbalancePct > 15 && isHeavy)) return '#ef4444';
    if (pct > 75 || (imbalancePct > 8 && isHeavy)) return '#f59e0b';
    return '#22c55e';
  };

  return {
    fl,
    fr,
    rl,
    rr,
    flPct,
    frPct,
    rlPct,
    rrPct,
    leftTotal,
    rightTotal,
    total,
    imbalancePct,
    heavySide,
    statusColor,
    flColor: zoneColor(flPct, heavySide === 'left'),
    frColor: zoneColor(frPct, heavySide === 'right'),
    rlColor: zoneColor(rlPct, heavySide === 'left'),
    rrColor: zoneColor(rrPct, heavySide === 'right'),
    shiftRatio: total > 0 ? (rightTotal - leftTotal) / total : 0,
  };
}

/**
 * Renders a realistic lorry photograph with an embedded open-cargo X-ray
 * imbalance & tilt indicator so cargo weight distribution is visibly clear
 * across every lorry image in the app.
 */
export default function LorryImbalancePhoto({
  src,
  alt,
  loadCells,
  roll = 0,
  className = '',
  imgClassName = '',
  compact = false,
  hideBadge = false,
}) {
  const info = computeLoadImbalance(loadCells);
  const tiltDeg = Math.max(
    -7,
    Math.min(
      7,
      (info.heavySide === 'left' ? -1 : info.heavySide === 'right' ? 1 : 0) *
        Math.min(info.imbalancePct * 0.22, 4.5) +
        roll * 0.12
    )
  );
  const shiftX = info.shiftRatio * 12;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Real lorry photo with subtle dynamic roll tilt */}
      <img
        src={src}
        alt={alt}
        className={`w-full h-full object-cover transition-transform duration-500 ${imgClassName}`}
        style={{ transform: `scale(1.06) rotate(${tiltDeg.toFixed(2)}deg)` }}
      />

      {/* Side imbalance ambient edge glow */}
      {info.imbalancePct > 8 && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-500"
          style={{
            background:
              info.heavySide === 'left'
                ? `linear-gradient(90deg, ${info.statusColor}55 0%, transparent 45%)`
                : `linear-gradient(270deg, ${info.statusColor}55 0%, transparent 45%)`,
          }}
        />
      )}

      {/* Compact mode: mini open-cargo shift bar */}
      {compact ? (
        !hideBadge && (
          <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-[#0A0A0A]/85 backdrop-blur-sm border border-[#007BA7]/35">
            <div className="flex items-center gap-0.5 flex-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: info.flColor }} />
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: info.rlColor }} />
              <div className="flex-1 h-1 bg-white/15 rounded-full relative overflow-hidden mx-0.5">
                <div
                  className="w-2 h-full rounded-full transition-all duration-300"
                  style={{
                    background: info.statusColor,
                    marginLeft: `${Math.max(0, Math.min(75, 42 + info.shiftRatio * 100))}%`,
                  }}
                />
              </div>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: info.frColor }} />
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: info.rrColor }} />
            </div>
            <span className="text-[8px] font-mono font-bold" style={{ color: info.statusColor }}>
              {info.imbalancePct > 8 ? `${info.heavySide === 'left' ? '←' : '→'}${info.imbalancePct.toFixed(0)}%` : 'OK'}
            </span>
          </div>
        )
      ) : !hideBadge ? (
        /* Full Open-Cargo X-Ray Cutaway HUD on the lorry photo */
        <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none flex flex-col items-end gap-1.5">
          <div className="rounded-xl bg-[#0A0A0A]/85 backdrop-blur-md border border-[#007BA7]/45 px-2.5 py-1.5 shadow-lg">
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="text-[8px] font-mono tracking-wider text-[#7ecce8]">OPEN CARGO BAY</span>
              <span className="text-[9px] font-mono font-bold" style={{ color: info.statusColor }}>
                {info.imbalancePct > 8
                  ? `${info.heavySide === 'left' ? '← LEFT' : '→ RIGHT'} ${info.imbalancePct.toFixed(1)}%`
                  : `BALANCED ${info.imbalancePct.toFixed(1)}%`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <svg viewBox="0 0 74 44" className="w-16 h-9">
                <rect x="4" y="4" width="66" height="36" rx="4" fill="rgba(10,10,10,0.68)" stroke="#007BA7" strokeWidth="1" strokeDasharray="3 2" />
                <line x1="37" y1="4" x2="37" y2="40" stroke="#007BA7" strokeWidth="0.6" opacity="0.55" />
                <line x1="4" y1="22" x2="70" y2="22" stroke="#007BA7" strokeWidth="0.6" opacity="0.55" />
                <rect x={10 + shiftX * 0.4} y="7" width="22" height="12" rx="2" fill={info.flColor} fillOpacity="0.88" />
                <rect x={42 + shiftX * 0.4} y="7" width="22" height="12" rx="2" fill={info.frColor} fillOpacity="0.88" />
                <rect x={10 + shiftX * 0.4} y="25" width="22" height="12" rx="2" fill={info.rlColor} fillOpacity="0.88" />
                <rect x={42 + shiftX * 0.4} y="25" width="22" height="12" rx="2" fill={info.rrColor} fillOpacity="0.88" />
              </svg>

              <svg viewBox="0 0 46 38" className="w-11 h-9">
                <line x1="4" y1="33" x2="42" y2="33" stroke="#FF2D92" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />
                <g transform={`translate(23, 24) rotate(${(tiltDeg * 2.5).toFixed(1)})`}>
                  <rect x="-16" y="2" width="32" height="3" rx="1" fill="#007BA7" />
                  <line x1="-15" y1="2" x2="-15" y2="-13" stroke="#7ecce8" strokeWidth="1.2" />
                  <line x1="15" y1="2" x2="15" y2="-13" stroke="#7ecce8" strokeWidth="1.2" />
                  <rect x={-13 + shiftX * 0.25} y="-10" width="11" height="11" rx="1.5" fill={info.flColor} />
                  <rect x={2 + shiftX * 0.25} y="-10" width="11" height="11" rx="1.5" fill={info.frColor} />
                </g>
              </svg>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
