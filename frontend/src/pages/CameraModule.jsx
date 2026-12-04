import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../components/layout/Header';
import { Camera, Upload, Play, Pause, Target, Scan, Image as ImageIcon } from 'lucide-react';
import { SCENE_MEDIA } from '../data/fleetMedia';
import { useSimStore } from '../stores/appStore';

const DETECTION_CLASSES = [
  { label: 'Car', color: '#22c55e' },
  { label: 'Truck', color: '#3b82f6' },
  { label: 'Person', color: '#f59e0b' },
  { label: 'Stop Sign', color: '#ef4444' },
  { label: 'Traffic Light', color: '#38bdf8' },
  { label: 'Obstacle', color: '#ef4444' },
  { label: 'Lane Marker', color: '#06b6d4' },
];

const CAMERA_FEEDS = [
  { id: 'highway', label: 'Expressway Dashcam', src: SCENE_MEDIA.dashcam },
  { id: 'lorry', label: 'Lead Lorry Convoy', src: '/images/truck-v1.jpg' },
  { id: 'bay', label: 'Warehouse Dock Cam', src: SCENE_MEDIA.warehouse },
];

function generateDetections() {
  const count = 3 + Math.floor(Math.random() * 4);
  const results = [];
  for (let i = 0; i < count; i++) {
    const cls = DETECTION_CLASSES[Math.floor(Math.random() * DETECTION_CLASSES.length)];
    const x = 60 + Math.random() * 460;
    const y = 70 + Math.random() * 210;
    const w = 65 + Math.random() * 115;
    const h = 45 + Math.random() * 95;
    results.push({
      label: cls.label,
      confidence: 0.74 + Math.random() * 0.24,
      bbox: [x, y, x + w, y + h],
      color: cls.color,
    });
  }
  return results;
}

function DetectionCanvas({ detections, frameIndex, bgSrc, isLive, roll, imbalancePct, heavySide, leftColor, rightColor }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.fillStyle = 'rgba(7, 23, 56, 0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.fillStyle = '#071a33';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(195, canvas.height);
    ctx.quadraticCurveTo(265, 290, 290 + Math.sin(frameIndex * 0.08) * 4, 175);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(445, canvas.height);
    ctx.quadraticCurveTo(370, 290, 350 + Math.sin(frameIndex * 0.08) * 4, 175);
    ctx.stroke();

    detections.forEach((det) => {
      const [x1, y1, x2, y2] = det.bbox;
      ctx.fillStyle = `${det.color}1c`;
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

      ctx.strokeStyle = det.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

      const label = `${det.label} ${(det.confidence * 100).toFixed(0)}%`;
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = det.color;
      ctx.fillRect(x1, y1 - 18, tw + 10, 18);
      ctx.fillStyle = det.color === '#38bdf8' ? '#071a33' : '#fff';
      ctx.fillText(label, x1 + 5, y1 - 5);

      const cs = 10;
      ctx.strokeStyle = det.color;
      ctx.lineWidth = 3;
      [
        [x1, y1, 1, 1],
        [x2, y1, -1, 1],
        [x1, y2, 1, -1],
        [x2, y2, -1, -1],
      ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cs);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cs, cy);
        ctx.stroke();
      });
    });

    if (isLive) {
      const scanY = (frameIndex * 8) % canvas.height;
      const scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
      scanGrad.addColorStop(0, 'transparent');
      scanGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.38)');
      scanGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 12, canvas.width, 24);
    }

    ctx.fillStyle = 'rgba(7, 26, 51, 0.78)';
    ctx.fillRect(8, 8, 295, 36);
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`YOLO11 · UFLD ACTIVE · ${detections.length} OBJECTS`, 16, 22);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(`FPS: ${isLive ? 26 : 0} · GPU: ${isLive ? 68 : 12}%`, 16, 36);

    const boxW = 186;
    const boxH = 92;
    const bx = canvas.width - boxW - 10;
    const by = canvas.height - boxH - 10;
    ctx.fillStyle = 'rgba(7, 26, 51, 0.86)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.font = 'bold 9px JetBrains Mono, monospace';
    ctx.fillStyle = '#e2f1fc';
    ctx.fillText('OPEN CARGO TILT HUD', bx + 8, by + 14);

    ctx.save();
    ctx.translate(bx + boxW / 2, by + 62);
    const tiltRad = (Math.max(-20, Math.min(20, roll)) * Math.PI) / 180;
    ctx.rotate(tiltRad);
    const shiftX = heavySide === 'left' ? -Math.min(imbalancePct * 0.45, 8) : Math.min(imbalancePct * 0.45, 8);

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-44, 4, 88, 6);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.lineTo(-42, -26);
    ctx.moveTo(42, 4);
    ctx.lineTo(42, -26);
    ctx.stroke();

    ctx.fillStyle = leftColor;
    ctx.fillRect(-34 + shiftX, -20, 26, 22);
    ctx.fillStyle = rightColor;
    ctx.fillRect(8 + shiftX, -20, 26, 22);
    ctx.restore();

    if (imbalancePct > 8) {
      ctx.fillStyle = imbalancePct > 15 ? '#ef4444' : '#f59e0b';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      const arrow = heavySide === 'left' ? '← Left heavy' : '→ Right heavy';
      ctx.fillText(`${arrow} ${imbalancePct.toFixed(0)}%`, bx + 8, by + boxH - 6);
    } else {
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.fillText(`BALANCED · ${roll.toFixed(1)}°`, bx + 8, by + boxH - 6);
    }
  }, [detections, frameIndex, isLive, roll, imbalancePct, heavySide, leftColor, rightColor]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      drawFrame();
    };
    img.src = bgSrc;
  }, [bgSrc, drawFrame]);

  useEffect(() => {
    drawFrame();
  }, [drawFrame]);

  return <canvas ref={canvasRef} width={640} height={400} className="w-full rounded-b-xl block" />;
}

export default function CameraModule() {
  const { vehicles, selectedVehicleId } = useSimStore();
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  const [isLive, setIsLive] = useState(false);
  const [detections, setDetections] = useState(() => generateDetections());
  const [frameIndex, setFrameIndex] = useState(0);
  const [activeFeedId, setActiveFeedId] = useState('highway');
  const [uploadedImage, setUploadedImage] = useState(null);
  const intervalRef = useRef(null);

  const toggleLive = useCallback(() => {
    setIsLive((prev) => {
      if (!prev) {
        setDetections(generateDetections());
        intervalRef.current = setInterval(() => {
          setDetections(generateDetections());
          setFrameIndex((f) => f + 1);
        }, 450);
      } else if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      return !prev;
    });
  }, []);

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    },
    []
  );

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedImage(ev.target?.result);
      setDetections(generateDetections());
    };
    reader.readAsDataURL(file);
  };

  const selectedFeed = CAMERA_FEEDS.find((f) => f.id === activeFeedId) || CAMERA_FEEDS[0];
  const activeBgSrc = uploadedImage || selectedFeed.src;

  const lc = vs?.loadCells || [];
  const leftLoad = (lc[0]?.weight || 0) + (lc[2]?.weight || 0);
  const rightLoad = (lc[1]?.weight || 0) + (lc[3]?.weight || 0);
  const imbalancePct = leftLoad + rightLoad > 0 ? (Math.abs(leftLoad - rightLoad) / (leftLoad + rightLoad)) * 100 : 0;
  const heavySide = leftLoad >= rightLoad ? 'left' : 'right';
  const leftColor = imbalancePct > 15 && heavySide === 'left' ? '#ef4444' : imbalancePct > 8 && heavySide === 'left' ? '#f59e0b' : '#22c55e';
  const rightColor = imbalancePct > 15 && heavySide === 'right' ? '#ef4444' : imbalancePct > 8 && heavySide === 'right' ? '#f59e0b' : '#22c55e';

  const stats = {
    vehicles: detections.filter((d) => ['Car', 'Truck'].includes(d.label)).length,
    signs: detections.filter((d) => ['Stop Sign', 'Traffic Light'].includes(d.label)).length,
    obstacles: detections.filter((d) => d.label === 'Obstacle').length,
    lanes: detections.filter((d) => d.label === 'Lane Marker').length,
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Camera AI Module" subtitle="YOLO11 object detection · UFLD lane tracking & open-cargo tilt overlay" />
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={toggleLive}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isLive
                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                : 'bg-gradient-to-r from-[#0284c7] to-[#0ea5e9] text-white hover:opacity-95 shadow-md font-bold'
            }`}
          >
            {isLive ? (
              <>
                <Pause size={15} /> Stop Live Inference
              </>
            ) : (
              <>
                <Play size={15} /> Start Live AI Camera
              </>
            )}
          </button>

          <label className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] cursor-pointer hover:border-[var(--primary)]">
            <Upload size={15} />
            Upload Photo
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </label>

          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            {CAMERA_FEEDS.map((feed) => (
              <button
                key={feed.id}
                onClick={() => {
                  setUploadedImage(null);
                  setActiveFeedId(feed.id);
                  setDetections(generateDetections());
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-all cursor-pointer ${
                  !uploadedImage && activeFeedId === feed.id
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent font-semibold'
                    : 'bg-[var(--card)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]'
                }`}
              >
                <ImageIcon size={12} /> {feed.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 cs-card p-0 overflow-hidden">
            <div className="p-3.5 border-b border-[var(--border)] flex items-center gap-2">
              <Camera size={15} className="text-[var(--primary)]" />
              <span className="text-[12px] font-mono font-semibold text-[var(--foreground)]">
                {uploadedImage ? 'CUSTOM UPLOAD · YOLO11 + UFLD' : `${selectedFeed.label.toUpperCase()} · YOLO11 + UFLD`}
              </span>
              <div className="ml-auto flex gap-2">
                {isLive ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-red-500/20 text-red-400 animate-pulse">● LIVE</span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-[var(--muted)] text-[var(--muted-foreground)] flex items-center gap-1">
                    <Scan size={10} /> SNAPSHOT READY
                  </span>
                )}
              </div>
            </div>
            <div className="relative bg-[#071a33]">
              <DetectionCanvas
                detections={detections}
                frameIndex={frameIndex}
                bgSrc={activeBgSrc}
                isLive={isLive}
                roll={vs?.imu.roll || 0}
                imbalancePct={imbalancePct}
                heavySide={heavySide}
                leftColor={leftColor}
                rightColor={rightColor}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="cs-card">
              <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">DETECTION SUMMARY</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Vehicles', count: stats.vehicles, color: '#3b82f6' },
                  { label: 'Signs', count: stats.signs, color: '#0284c7' },
                  { label: 'Obstacles', count: stats.obstacles, color: '#ef4444' },
                  { label: 'Lane Lines', count: Math.max(2, stats.lanes), color: '#06b6d4' },
                ].map((s) => (
                  <div key={s.label} className="p-2.5 rounded-xl text-center" style={{ background: `${s.color}18`, border: `1px solid ${s.color}38` }}>
                    <div className="text-xl font-bold font-mono" style={{ color: s.color }}>
                      {s.count}
                    </div>
                    <div className="text-[10px] font-medium text-[var(--muted-foreground)]">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="cs-card">
              <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-3">ACTIVE DETECTIONS</h3>
              <div className="space-y-2">
                <AnimatePresence>
                  {detections.map((det, i) => (
                    <motion.div
                      key={`${det.label}-${i}`}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="flex items-center gap-2 p-2 rounded-xl"
                      style={{ background: `${det.color}14`, border: `1px solid ${det.color}35` }}
                    >
                      <Target size={12} style={{ color: det.color }} />
                      <span className="text-[11px] font-semibold flex-1" style={{ color: det.color }}>
                        {det.label}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--muted-foreground)]">{(det.confidence * 100).toFixed(1)}%</span>
                      <div className="w-10 progress-bar h-1.5">
                        <div className="h-full rounded-full" style={{ width: `${det.confidence * 100}%`, background: det.color }} />
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            <div className="cs-card">
              <h3 className="text-[11px] font-mono text-[var(--muted-foreground)] mb-2">MODEL INFO</h3>
              <div className="space-y-1.5 text-[11px]">
                {[
                  { k: 'Detection Model', v: 'YOLO11n' },
                  { k: 'Lane Model', v: 'UFLD v2' },
                  { k: 'Classes', v: '80 COCO + Lorry' },
                  { k: 'Input Size', v: '640×640' },
                  { k: 'Precision', v: 'FP16 Accelerated' },
                ].map(({ k, v }) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-[var(--muted-foreground)]">{k}</span>
                    <span className="font-mono text-[var(--primary)] font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
