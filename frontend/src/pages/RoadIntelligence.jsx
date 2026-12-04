import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useSimStore, useThemeStore } from '../stores/appStore';
import Header from '../components/layout/Header';
import {
  AlertTriangle,
  Navigation,
  TrendingUp,
  Wind,
  Eye,
  Gauge,
  Camera,
  Database,
  Download,
  RotateCcw,
  Play,
  Pause,
  PlusCircle,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { SCENE_MEDIA } from '../data/fleetMedia';

const elHist = Array(60).fill(120);
const gradHist = Array(60).fill(0);
const curvHist = Array(60).fill(0);
const driftHist = Array.from({ length: 40 }, (_, i) => ({
  t: i,
  predictedRisk: 28,
  groundTruthRisk: 26,
  drift: 2,
}));

const CAMERA_FEED_PRESETS = [
  { id: 'dashcam', label: 'Highway Dashcam', src: SCENE_MEDIA.dashcam },
  { id: 'convoy', label: 'Mountain Corridor', src: '/images/truck-v1.jpg' },
  { id: 'ramp', label: 'Slope / Dock Ramp', src: SCENE_MEDIA.warehouse },
];

const MODEL_CHECKPOINTS = [
  { id: 'v3.2-curr', label: 'v3.2 (Active)', f1: 94.1, rollbackRecall: 91.4, latencyMs: 14, drift: 'Elevated on >4% slope' },
  { id: 'v3.1-prev', label: 'v3.1 (Rollback Target)', f1: 95.3, rollbackRecall: 96.2, latencyMs: 12, drift: 'Nominal (<3%)' },
  { id: 'v3.0-base', label: 'v3.0 (Baseline)', f1: 92.8, rollbackRecall: 93.0, latencyMs: 11, drift: 'Nominal (<4%)' },
];

function estimateSurfaceFriction(surfaceCondition = '', precipitation = 0) {
  let base = 0.78;
  const s = surfaceCondition.toLowerCase();
  if (s.includes('worn')) base = 0.66;
  else if (s.includes('concrete')) base = 0.74;
  else if (s.includes('gravel') || s.includes('poor')) base = 0.52;
  const wetPenalty = Math.min(0.22, precipitation * 0.018);
  return Math.max(0.25, Number((base - wetPenalty).toFixed(2)));
}

function buildCameraPerception(frameIdx, road, weather) {
  const curveShift = (road.nextCurve?.direction === 'left' ? -1 : road.nextCurve?.direction === 'right' ? 1 : 0) * road.curvature;
  const laneOffsetM = Number((Math.sin(frameIdx * 0.14) * 0.22 + curveShift * 0.35).toFixed(2));
  const laneConfidence = Number(Math.max(0.62, Math.min(0.99, 0.94 - (weather.visibility < 1500 ? 0.18 : 0) - Math.abs(laneOffsetM) * 0.15)).toFixed(2));
  const obstacleDistM = Number(Math.max(14, 72 - road.curvature * 32 + Math.cos(frameIdx * 0.11) * 14).toFixed(1));

  const objects = [
    {
      label: road.curvature > 0.45 ? 'Curve Warning' : 'Lead Truck',
      confidence: Number((0.86 + (frameIdx % 7) * 0.015).toFixed(2)),
      distM: obstacleDistM,
      bbox: [240 + curveShift * 70, 128, 355 + curveShift * 70, 212],
      color: road.curvature > 0.45 ? '#f59e0b' : '#007BA7',
    },
    {
      label: 'UFLD Left Lane',
      confidence: laneConfidence,
      distM: 18.0,
      bbox: [152, 195, 228, 285],
      color: '#22c55e',
    },
    {
      label: Math.abs(road.gradient) > 3.5 ? 'Steep Grade Sign' : 'Side Vehicle',
      confidence: Number((0.79 + (frameIdx % 5) * 0.025).toFixed(2)),
      distM: Number((obstacleDistM * 0.72).toFixed(1)),
      bbox: [415, 138, 505, 218],
      color: Math.abs(road.gradient) > 3.5 ? '#FF2D92' : '#38bdf8',
    },
  ];

  return { laneOffsetM, laneConfidence, obstacleDistM, objects };
}

function CameraRoadFusionCanvas({ bgSrc, isLive, frameIdx, road, imu, perception }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.fillStyle = 'rgba(10, 15, 28, 0.36)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, W, H);
    }

    // Horizon tilt line synced with IMU roll & road gradient
    const horizonY = H * 0.45 + road.gradient * 2.5;
    const rollRad = (Math.max(-15, Math.min(15, imu.roll)) * Math.PI) / 180;
    ctx.save();
    ctx.translate(W / 2, horizonY);
    ctx.rotate(rollRad * 0.45);
    ctx.strokeStyle = 'rgba(255, 45, 146, 0.65)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-W * 0.4, 0);
    ctx.lineTo(W * 0.4, 0);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    // UFLD projected lane curvature corridor
    const curveDir = road.nextCurve?.direction === 'left' ? -1 : road.nextCurve?.direction === 'right' ? 1 : 0;
    const bendPx = curveDir * road.curvature * 110;
    const vanishX = W / 2 + bendPx;
    const vanishY = H * 0.48;

    ctx.fillStyle = 'rgba(0, 123, 167, 0.16)';
    ctx.beginPath();
    ctx.moveTo(W * 0.24, H);
    ctx.quadraticCurveTo(W * 0.36 + bendPx * 0.35, H * 0.72, vanishX - 28, vanishY);
    ctx.lineTo(vanishX + 28, vanishY);
    ctx.quadraticCurveTo(W * 0.64 + bendPx * 0.35, H * 0.72, W * 0.76, H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = Math.abs(perception.laneOffsetM) > 0.35 ? '#f59e0b' : '#22c55e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, H);
    ctx.quadraticCurveTo(W * 0.36 + bendPx * 0.35, H * 0.72, vanishX - 28, vanishY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W * 0.76, H);
    ctx.quadraticCurveTo(W * 0.64 + bendPx * 0.35, H * 0.72, vanishX + 28, vanishY);
    ctx.stroke();

    // Detection bounding boxes
    perception.objects.forEach((obj) => {
      const [x1, y1, x2, y2] = obj.bbox;
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

      const tag = `${obj.label} ${(obj.confidence * 100).toFixed(0)}% · ${obj.distM}m`;
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      const tw = ctx.measureText(tag).width;
      ctx.fillStyle = obj.color;
      ctx.fillRect(x1, y1 - 17, tw + 10, 17);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tag, x1 + 5, y1 - 5);
    });

    // Top-left Telemetry HUD
    ctx.fillStyle = 'rgba(10, 10, 14, 0.85)';
    ctx.fillRect(10, 10, 290, 42);
    ctx.strokeStyle = 'rgba(0, 123, 167, 0.55)';
    ctx.strokeRect(10, 10, 290, 42);
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.fillStyle = '#7ecce8';
    ctx.fillText(`CAMERA × ROAD FUSION · ${isLive ? 'STREAMING' : 'PAUSED'}`, 18, 26);
    ctx.fillStyle = '#FF2D92';
    ctx.fillText(
      `LANE DRIFT: ${perception.laneOffsetM >= 0 ? '+' : ''}${perception.laneOffsetM}m · SLOPE: ${road.gradient.toFixed(1)}%`,
      18,
      42
    );
  }, [isLive, road, imu.roll, perception, frameIdx]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
    img.src = bgSrc;
  }, [bgSrc, draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  return <canvas ref={canvasRef} width={640} height={300} className="w-full h-full object-cover rounded-xl block" />;
}

export default function RoadIntelligence() {
  const { vehicles, selectedVehicleId, weather } = useSimStore();
  const { mode } = useThemeStore();
  const isLight = mode === 'light';
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];

  const [camLive, setCamLive] = useState(true);
  const [camFeedId, setCamFeedId] = useState('dashcam');
  const [frameIdx, setFrameIdx] = useState(1);
  const [activeCheckpoint, setActiveCheckpoint] = useState('v3.2-curr');
  const [trainingSamples, setTrainingSamples] = useState([]);

  useEffect(() => {
    if (!camLive) return undefined;
    const id = setInterval(() => {
      setFrameIdx((f) => f + 1);
    }, 900);
    return () => clearInterval(id);
  }, [camLive]);

  const road = vs?.road;
  const gps = vs?.gps;
  const risk = vs?.risk;
  const vehicle = vs?.vehicle;
  const imu = vs?.imu;
  const loadCells = vs?.loadCells || [];

  const perception = useMemo(
    () => (road ? buildCameraPerception(frameIdx, road, weather) : { laneOffsetM: 0, laneConfidence: 0.9, obstacleDistM: 50, objects: [] }),
    [frameIdx, road, weather]
  );

  // Derived multimodal feature vector for model training & rollback auditing
  const featureVector = useMemo(() => {
    if (!vs) return null;
    const fl = loadCells[0]?.weight || 0;
    const fr = loadCells[1]?.weight || 0;
    const rl = loadCells[2]?.weight || 0;
    const rr = loadCells[3]?.weight || 0;
    const totalLoadKg = fl + fr + rl + rr;
    const leftKg = fl + rl;
    const rightKg = fr + rr;
    const lateralImbalancePct = totalLoadKg > 0 ? Number(((Math.abs(leftKg - rightKg) / totalLoadKg) * 100).toFixed(1)) : 0;
    const backLoadRatio = totalLoadKg > 0 ? Number((((rl + rr) / totalLoadKg) * 100).toFixed(1)) : 50;
    const mu = estimateSurfaceFriction(road.surfaceCondition, weather.precipitation);
    const ttcSec = vehicle.speed > 2 ? Number((perception.obstacleDistM / (vehicle.speed / 3.6)).toFixed(2)) : 99;
    const rollbackRiskIndex = Number(
      Math.min(
        100,
        Math.max(
          0,
          Math.abs(road.gradient) * 5.2 +
            (backLoadRatio > 55 ? (backLoadRatio - 50) * 1.4 : 0) +
            (1 - mu) * 32 +
            (vehicle.speed > road.speedLimit ? 14 : 0)
        )
      ).toFixed(1)
    );

    return {
      frameId: `FRM-${String(frameIdx).padStart(4, '0')}`,
      timestamp: new Date().toISOString(),
      modelCheckpoint: activeCheckpoint,
      roadCurvature: Number(road.curvature.toFixed(3)),
      slopeGradientPct: Number(road.gradient.toFixed(2)),
      surfaceFrictionMu: mu,
      speedKmh: Math.round(vehicle.speed),
      rollDeg: Number(imu.roll.toFixed(2)),
      pitchDeg: Number(imu.pitch.toFixed(2)),
      totalLoadKg: Number(totalLoadKg.toFixed(1)),
      lateralImbalancePct,
      backAxleRatioPct: backLoadRatio,
      camLaneOffsetM: perception.laneOffsetM,
      camLaneConf: perception.laneConfidence,
      camObstacleDistM: perception.obstacleDistM,
      camTtcSec: ttcSec,
      predictedRiskPct: risk.overall,
      groundTruthRiskPct: Math.round((risk.overall * 0.55 + rollbackRiskIndex * 0.45)),
      rollbackRiskIndex,
    };
  }, [vs, loadCells, road, weather.precipitation, vehicle, imu, perception, frameIdx, activeCheckpoint, risk]);

  useEffect(() => {
    if (!featureVector) return;
    const drift = Math.abs(featureVector.predictedRiskPct - featureVector.groundTruthRiskPct);
    driftHist.push({
      t: frameIdx,
      predictedRisk: featureVector.predictedRiskPct,
      groundTruthRisk: featureVector.groundTruthRiskPct,
      drift: Number(drift.toFixed(1)),
    });
    if (driftHist.length > 40) driftHist.shift();

    // Auto-record rollback / edge-case training frames when slope, curve, or drift spikes
    const isEdgeCase =
      drift >= 8 ||
      Math.abs(featureVector.slopeGradientPct) >= 3.5 ||
      featureVector.roadCurvature >= 0.45 ||
      featureVector.rollbackRiskIndex >= 45;

    if (isEdgeCase) {
      setTrainingSamples((prev) => {
        const label =
          featureVector.rollbackRiskIndex >= 60
            ? 'slope_rollback_high'
            : featureVector.rollDeg >= 10 || featureVector.lateralImbalancePct >= 15
              ? 'rollover_edge'
              : 'drift_review';
        const nextItem = {
          ...featureVector,
          drift,
          label,
          rollbackFlag: drift >= 10 || activeCheckpoint === 'v3.2-curr' && featureVector.rollbackRiskIndex >= 50,
        };
        return [nextItem, ...prev.filter((p) => p.frameId !== nextItem.frameId)].slice(0, 12);
      });
    }
  }, [featureVector, frameIdx, activeCheckpoint]);

  const captureManualSample = () => {
    if (!featureVector) return;
    const drift = Math.abs(featureVector.predictedRiskPct - featureVector.groundTruthRiskPct);
    setTrainingSamples((prev) => [
      {
        ...featureVector,
        drift,
        label: featureVector.rollbackRiskIndex >= 50 ? 'slope_rollback_high' : 'nominal_verified',
        rollbackFlag: drift >= 8,
      },
      ...prev,
    ].slice(0, 12));
  };

  const exportTrainingJsonl = () => {
    const rows = trainingSamples.length > 0 ? trainingSamples : featureVector ? [featureVector] : [];
    const blob = new Blob([rows.map((r) => JSON.stringify(r)).join('\n')], { type: 'application/x-ndjson' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cargosense-road-cam-training-${activeCheckpoint}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!vs) return null;

  elHist.push(gps.elevation);
  elHist.shift();
  gradHist.push(road.gradient);
  gradHist.shift();
  curvHist.push(road.curvature * 100);
  curvHist.shift();

  const chartData = elHist.map((e, i) => ({ i, elevation: e, gradient: gradHist[i], curvature: curvHist[i] }));

  const roadColor = road.curvature > 0.6 ? '#ef4444' : road.curvature > 0.3 ? '#f59e0b' : '#22c55e';
  const gradColor = Math.abs(road.gradient) > 6 ? '#ef4444' : Math.abs(road.gradient) > 3 ? '#f59e0b' : '#22c55e';
  const activeFeed = CAMERA_FEED_PRESETS.find((f) => f.id === camFeedId) || CAMERA_FEED_PRESETS[0];
  const driftDelta = featureVector ? Math.abs(featureVector.predictedRiskPct - featureVector.groundTruthRiskPct) : 0;

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Road Intelligence"
        subtitle="Camera AI × Road geometry fusion, training feature vectors & model rollback finder"
      />
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Top Corridor Banner */}
        <div className="relative rounded-2xl overflow-hidden border border-[var(--border)] shadow-lg min-h-[140px] flex items-end">
          <img src={SCENE_MEDIA.dashcam} alt="Highway Corridor Terrain" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />
          <div className="relative z-10 w-full p-5 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <div className="text-[10px] font-mono text-[#7ecce8] tracking-wider">CORRIDOR TOPOGRAPHY · {vehicle.plateNumber}</div>
              <h2 className="text-xl font-bold">
                {road.roadType} — {road.surfaceCondition}
              </h2>
              <p className="text-xs text-slate-200/85 mt-0.5">
                Elevation {gps.elevation.toFixed(0)}m · Gradient {road.gradient >= 0 ? '+' : ''}
                {road.gradient.toFixed(1)}% · Curvature {(road.curvature * 100).toFixed(0)}% · Friction μ={featureVector?.surfaceFrictionMu}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 font-mono text-xs">
              AI REC SPEED: <span className="text-emerald-400 font-bold">{risk.recommendedSpeed} km/h</span>
            </div>
          </div>
        </div>

        {/* Road Geometry KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Road Type', value: road.roadType, color: isLight ? '#4F46E5' : '#007BA7', icon: Navigation },
            { label: 'Speed Limit', value: `${road.speedLimit} km/h`, color: vehicle.speed > road.speedLimit ? '#ef4444' : '#22c55e', icon: Gauge },
            { label: 'Surface Friction (μ)', value: `${featureVector?.surfaceFrictionMu} · ${road.surfaceCondition.split(' ')[0]}`, color: isLight ? '#0D9488' : '#FF2D92', icon: Navigation },
            { label: 'Slope Gradient', value: `${road.gradient >= 0 ? '+' : ''}${road.gradient.toFixed(1)}%`, color: gradColor, icon: TrendingUp },
          ].map((c) => (
            <div key={c.label} className="cs-card !p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <c.icon size={14} style={{ color: c.color }} />
                <span className="text-[11px] text-[var(--muted-foreground)]">{c.label}</span>
              </div>
              <div className="text-base font-bold font-mono" style={{ color: c.color }}>
                {c.value}
              </div>
            </div>
          ))}
        </div>

        {/* NEW: Camera Module × Road Geometry Live Fusion Visualization */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 cs-card !p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Camera size={16} className="text-[var(--primary)]" />
                <div>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">
                    Camera Module × Road Geometry Visualization
                  </h3>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    YOLO11 obstacle detection + UFLD lane curvature &amp; slope horizon projection
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {CAMERA_FEED_PRESETS.map((feed) => (
                  <button
                    key={feed.id}
                    onClick={() => setCamFeedId(feed.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono border cursor-pointer transition-all ${
                      camFeedId === feed.id
                        ? 'bg-[var(--primary)] text-white border-transparent font-bold'
                        : 'bg-[var(--muted)] text-[var(--muted-foreground)] border-[var(--border)]'
                    }`}
                  >
                    {feed.label}
                  </button>
                ))}
                <button
                  onClick={() => setCamLive((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold bg-[var(--muted)] border border-[var(--border)] text-[var(--foreground)] flex items-center gap-1 cursor-pointer"
                >
                  {camLive ? <Pause size={10} /> : <Play size={10} />}
                  {camLive ? 'Live' : 'Paused'}
                </button>
              </div>
            </div>

            <div className="relative bg-[#0A0A0A] rounded-xl overflow-hidden border border-[var(--border)] h-[280px]">
              <CameraRoadFusionCanvas
                bgSrc={activeFeed.src}
                isLive={camLive}
                frameIdx={frameIdx}
                road={road}
                imu={imu}
                perception={perception}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Lane Offset', value: `${perception.laneOffsetM >= 0 ? '+' : ''}${perception.laneOffsetM} m`, warn: Math.abs(perception.laneOffsetM) > 0.3 },
                { label: 'UFLD Lane Conf', value: `${(perception.laneConfidence * 100).toFixed(0)}%`, warn: perception.laneConfidence < 0.75 },
                { label: 'Lead Clearance', value: `${perception.obstacleDistM} m`, warn: perception.obstacleDistM < 28 },
                { label: 'Forward TTC', value: `${featureVector?.camTtcSec} s`, warn: (featureVector?.camTtcSec || 99) < 3.0 },
              ].map((m) => (
                <div key={m.label} className="p-2.5 rounded-xl bg-[var(--muted)] border border-[var(--border)]">
                  <div className="text-[10px] text-[var(--muted-foreground)]">{m.label}</div>
                  <div className={`text-sm font-mono font-bold mt-0.5 ${m.warn ? 'text-amber-500' : 'text-[var(--foreground)]'}`}>
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Upcoming Curve & Rollback-Relevant Dynamics */}
          <div className="xl:col-span-5 flex flex-col gap-4">
            <motion.div
              animate={{ borderColor: road.nextCurve.direction !== 'straight' ? '#f59e0b40' : '#22c55e40' }}
              className="cs-card !p-4 border-2"
            >
              <div className="flex items-center gap-4">
                <div className="relative w-18 h-18 shrink-0">
                  <svg viewBox="0 0 80 80" className="w-full h-full">
                    <circle cx="40" cy="40" r="35" fill="none" stroke="var(--muted)" strokeWidth="4" />
                    <circle
                      cx="40"
                      cy="40"
                      r="35"
                      fill="none"
                      stroke={road.nextCurve.direction !== 'straight' ? '#f59e0b' : '#22c55e'}
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.min(road.curvature * 220, 220)} 220`}
                    />
                    <text x="40" y="38" textAnchor="middle" fontSize="11" fontWeight="bold" fill="var(--foreground)" fontFamily="monospace">
                      {road.curvature > 0 ? (1 / road.curvature / 10).toFixed(0) : '∞'}
                    </text>
                    <text x="40" y="50" textAnchor="middle" fontSize="8" fill="#8884aa" fontFamily="monospace">
                      radius m
                    </text>
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-[var(--foreground)] mb-1">
                    {road.nextCurve.direction === 'straight'
                      ? '✓ Straight Corridor Ahead'
                      : `⚠ ${road.nextCurve.direction === 'left' ? '← Sharp Left' : '→ Sharp Right'} Curve`}
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="text-[10px] text-[var(--muted-foreground)]">Distance</div>
                      <div className="text-xs font-mono font-bold text-[var(--foreground)]">{road.nextCurve.distance.toFixed(0)}m</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--muted-foreground)]">Radius</div>
                      <div className="text-xs font-mono font-bold" style={{ color: roadColor }}>
                        {road.nextCurve.radius.toFixed(0)}m
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--muted-foreground)]">Rec. Speed</div>
                      <div className="text-xs font-mono font-bold text-[var(--primary)]">{risk.recommendedSpeed} km/h</div>
                    </div>
                  </div>
                  {road.warnings.map((w, i) => (
                    <div key={i} className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-500">
                      <AlertTriangle size={11} />
                      {w}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Camera Detection Feed Breakdown */}
            <div className="cs-card !p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider">
                    Camera Detections Synced to Road Frame
                  </h3>
                  <span className="text-[10px] font-mono text-[var(--primary)]">{featureVector?.frameId}</span>
                </div>
                <div className="space-y-2">
                  {perception.objects.map((obj, idx) => (
                    <div
                      key={`${obj.label}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--muted)] border border-[var(--border)] text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: obj.color }} />
                        <span className="font-semibold text-[var(--foreground)]">{obj.label}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-[var(--muted-foreground)]">{obj.distM}m</span>
                        <span className="font-bold text-[var(--primary)]">{(obj.confidence * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-[11px] font-mono">
                <span className="text-[var(--muted-foreground)]">Slope Rollback Risk Index</span>
                <span
                  className={`font-bold ${
                    (featureVector?.rollbackRiskIndex || 0) > 55
                      ? 'text-rose-500'
                      : (featureVector?.rollbackRiskIndex || 0) > 35
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                >
                  {featureVector?.rollbackRiskIndex}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* NEW: Model Training Dataset & Rollback Finder Panel */}
        <div className="cs-card !p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isLight ? 'bg-[#EEF0FF] text-[#4F46E5]' : 'bg-[#007BA7]/20 text-[#7ecce8]'
                }`}
              >
                <Database size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">
                  Model Training Feature Pipeline &amp; Rollback Finder
                </h3>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Synced Camera + Road + IMU + Load-Cell training vectors, prediction drift monitoring &amp; checkpoint rollback selection
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={captureManualSample}
                className="px-3 py-1.5 rounded-xl bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold text-[var(--foreground)] hover:border-[var(--primary)] flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={13} className="text-[var(--primary)]" />
                Capture Sample
              </button>
              <button
                onClick={exportTrainingJsonl}
                className={`px-3 py-1.5 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:opacity-95 ${
                  isLight ? 'bg-[#4F46E5]' : 'bg-gradient-to-r from-[#007BA7] to-[#FF2D92]'
                }`}
              >
                <Download size={13} />
                Export Training JSONL ({trainingSamples.length || 1})
              </button>
            </div>
          </div>

          {/* Live Multimodal Feature Vector (12 features) */}
          {featureVector && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
                Live Training Feature Vector X(t) · [Road + Camera + IMU + ESP32 Load Cells]
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {[
                  { k: 'road_curvature', v: featureVector.roadCurvature },
                  { k: 'slope_grad_%', v: featureVector.slopeGradientPct },
                  { k: 'friction_mu', v: featureVector.surfaceFrictionMu },
                  { k: 'pitch_deg', v: `${featureVector.pitchDeg}°` },
                  { k: 'roll_deg', v: `${featureVector.rollDeg}°` },
                  { k: 'speed_kmh', v: featureVector.speedKmh },
                  { k: 'total_load_kg', v: featureVector.totalLoadKg },
                  { k: 'back_ratio_%', v: featureVector.backAxleRatioPct },
                  { k: 'lat_imbal_%', v: featureVector.lateralImbalancePct },
                  { k: 'cam_lane_off_m', v: featureVector.camLaneOffsetM },
                  { k: 'cam_obst_dist_m', v: featureVector.camObstacleDistM },
                  { k: 'cam_ttc_sec', v: featureVector.camTtcSec },
                ].map((f) => (
                  <div key={f.k} className="px-2.5 py-2 rounded-lg bg-[var(--muted)] border border-[var(--border)]">
                    <div className="text-[9.5px] font-mono text-[var(--muted-foreground)] truncate">{f.k}</div>
                    <div className="text-xs font-mono font-bold text-[var(--foreground)] mt-0.5">{f.v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Model Checkpoints + Prediction Drift vs Ground Truth Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase text-[var(--muted-foreground)]">
                  Model Checkpoint Rollback Selector
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    driftDelta >= 10
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-emerald-500/15 text-emerald-500'
                  }`}
                >
                  Drift Δ: {driftDelta.toFixed(1)}%
                </span>
              </div>

              {MODEL_CHECKPOINTS.map((cp) => {
                const selected = activeCheckpoint === cp.id;
                return (
                  <button
                    key={cp.id}
                    onClick={() => setActiveCheckpoint(cp.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-[var(--sand-glow)] border-[var(--primary)]'
                        : 'bg-[var(--muted)] border-[var(--border)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--foreground)]">
                        {selected ? <CheckCircle2 size={13} className="text-[var(--primary)]" /> : <RotateCcw size={12} className="text-[var(--muted-foreground)]" />}
                        {cp.label}
                      </div>
                      <div className="text-[10px] text-[var(--muted-foreground)] mt-0.5 font-mono">
                        F1: {cp.f1}% · Rollback Recall: {cp.rollbackRecall}% · {cp.latencyMs}ms
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--primary)] font-semibold shrink-0">
                      {cp.drift}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 p-3.5 rounded-xl bg-[var(--muted)]/55 border border-[var(--border)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono text-[var(--muted-foreground)] flex items-center gap-1.5">
                  <Activity size={12} className="text-[var(--primary)]" />
                  PREDICTION VS GROUND-TRUTH STABILITY (ROLLBACK DRIFT MONITOR)
                </span>
                <span className="text-[10px] font-mono text-[var(--muted-foreground)]">Active: {activeCheckpoint}</span>
              </div>
              <ResponsiveContainer width="100%" height={175}>
                <LineChart data={[...driftHist]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="t" hide />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} />
                  <Tooltip contentStyle={{ background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--foreground)' }} />
                  <Line type="monotone" dataKey="predictedRisk" stroke={isLight ? '#4F46E5' : '#007BA7'} strokeWidth={2} dot={false} name="Model Predicted %" />
                  <Line type="monotone" dataKey="groundTruthRisk" stroke={isLight ? '#2EB8AC' : '#22c55e'} strokeWidth={2} dot={false} name="Physics Ground Truth %" />
                  <Line type="monotone" dataKey="drift" stroke="#FF2D92" strokeWidth={1.8} dot={false} name="Drift / Rollback Signal %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Captured Edge-Case Training & Rollback Table */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--muted)] text-[10px] font-mono uppercase text-[var(--muted-foreground)] border-b border-[var(--border)]">
                  <th className="text-left py-2 px-3">Frame ID</th>
                  <th className="text-left py-2 px-3">Slope / Curve</th>
                  <th className="text-left py-2 px-3">Cam Offset / Obst</th>
                  <th className="text-right py-2 px-3">Back Load / Total</th>
                  <th className="text-right py-2 px-3">Drift Δ</th>
                  <th className="text-center py-2 px-3">Training Tag / Rollback</th>
                </tr>
              </thead>
              <tbody>
                {trainingSamples.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 px-3 text-center text-[11px] text-[var(--muted-foreground)]">
                      Monitoring live telemetry — click <strong>Capture Sample</strong> or wait for slope/curve/drift edge cases to log automatically.
                    </td>
                  </tr>
                ) : (
                  trainingSamples.map((s) => (
                    <tr key={s.frameId} className="border-b border-[var(--border)]/50 hover:bg-[var(--muted)]/50">
                      <td className="py-2 px-3 font-mono font-bold text-[var(--primary)]">
                        {s.frameId}
                        <span className="block text-[9px] font-normal text-[var(--muted-foreground)]">{s.modelCheckpoint}</span>
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {s.slopeGradientPct}% · {(s.roadCurvature * 100).toFixed(0)}% curv
                      </td>
                      <td className="py-2 px-3 font-mono">
                        {s.camLaneOffsetM}m · {s.camObstacleDistM}m
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        {s.backAxleRatioPct}% · {s.totalLoadKg}kg
                      </td>
                      <td className={`py-2 px-3 text-right font-mono font-bold ${s.drift >= 8 ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {s.drift.toFixed(1)}%
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                            s.rollbackFlag
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {s.rollbackFlag ? 'ROLLBACK CANDIDATE' : s.label}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Elevation + Curvature History Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="cs-card">
            <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">ELEVATION PROFILE</h3>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="elGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isLight ? '#4F46E5' : '#007BA7'} stopOpacity={0.45} />
                    <stop offset="95%" stopColor={isLight ? '#4F46E5' : '#007BA7'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="i" hide />
                <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} unit="m" />
                <Tooltip contentStyle={{ background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--foreground)' }} />
                <Area type="monotone" dataKey="elevation" stroke={isLight ? '#4F46E5' : '#007BA7'} fill="url(#elGrad)" strokeWidth={2} dot={false} name="Elevation m" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="cs-card">
            <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">CURVATURE &amp; GRADIENT HISTORY</h3>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData}>
                <XAxis dataKey="i" hide />
                <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} />
                <Tooltip contentStyle={{ background: 'var(--card-solid)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11, color: 'var(--foreground)' }} />
                <Line type="monotone" dataKey="curvature" stroke={isLight ? '#4F46E5' : '#007BA7'} dot={false} strokeWidth={2} name="Curvature %" />
                <Line type="monotone" dataKey="gradient" stroke={isLight ? '#2EB8AC' : '#FF2D92'} dot={false} strokeWidth={2} name="Gradient %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weather Impact Assessment */}
        <div className="cs-card">
          <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">Weather Impact Assessment</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Visibility',
                value: `${(weather.visibility / 1000).toFixed(1)}km`,
                risk: weather.visibility < 1000 ? 'HIGH' : weather.visibility < 4000 ? 'MOD' : 'LOW',
                color: weather.visibility < 1000 ? '#ef4444' : weather.visibility < 4000 ? '#f59e0b' : '#22c55e',
                icon: Eye,
              },
              {
                label: 'Wind',
                value: `${Math.round(weather.windSpeed)} km/h`,
                risk: weather.windSpeed > 50 ? 'HIGH' : weather.windSpeed > 25 ? 'MOD' : 'LOW',
                color: weather.windSpeed > 50 ? '#ef4444' : weather.windSpeed > 25 ? '#f59e0b' : '#22c55e',
                icon: Wind,
              },
              {
                label: 'Rain',
                value: `${weather.precipitation.toFixed(1)}mm`,
                risk: weather.precipitation > 20 ? 'HIGH' : weather.precipitation > 5 ? 'MOD' : 'LOW',
                color: weather.precipitation > 20 ? '#ef4444' : weather.precipitation > 5 ? '#f59e0b' : '#22c55e',
                icon: Navigation,
              },
              {
                label: 'Temperature',
                value: `${Math.round(weather.temperature)}°C`,
                risk: weather.temperature > 42 ? 'HIGH' : 'LOW',
                color: weather.temperature > 42 ? '#ef4444' : '#22c55e',
                icon: Gauge,
              },
            ].map((w) => (
              <div key={w.label} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${w.color}20` }}>
                  <w.icon size={16} style={{ color: w.color }} />
                </div>
                <div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">{w.label}</div>
                  <div className="text-sm font-mono font-bold text-[var(--foreground)]">{w.value}</div>
                  <div className="text-[9px] font-mono px-1 py-0.5 rounded" style={{ background: `${w.color}20`, color: w.color }}>
                    {w.risk} RISK
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
