import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSimStore } from '../stores/appStore';
import Header from '../components/layout/Header';
import {
  AlertTriangle,
  CheckCircle,
  AlertOctagon,
  Volume2,
  Phone,
  Navigation,
  Fuel,
  CornerUpLeft,
  CornerUpRight,
  ArrowUp,
  Clock,
  Flag,
  Gauge,
  User,
  Scale,
} from 'lucide-react';
import LorryImbalancePhoto, { computeLoadImbalance } from '../components/LorryImbalancePhoto';
import { getVehicleMedia } from '../data/fleetMedia';

let L = null;

function DriverNavMap({ lat, lng, heading, route, routeIndex, riskLevel, plateNumber, hasHazard, hazardLabel }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const truckMarker = useRef(null);
  const routeLine = useRef(null);
  const originMarker = useRef(null);
  const destMarker = useRef(null);
  const waypointMarker = useRef(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    let mounted = true;

    import('leaflet').then((leaflet) => {
      if (!mounted || !mapRef.current) return;
      L = leaflet.default;
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      });

      const map = L.map(mapRef.current, {
        center: [lat, lng],
        zoom: 13,
        zoomControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        className: 'map-tiles',
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      mapInstance.current = map;
    });

    return () => {
      mounted = false;
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
      truckMarker.current = null;
      routeLine.current = null;
      originMarker.current = null;
      destMarker.current = null;
      waypointMarker.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !L) return;
    const map = mapInstance.current;
    const riskColor = riskLevel === 'critical' ? '#ef4444' : riskLevel === 'warning' ? '#f59e0b' : '#22c55e';

    if (route && route.length > 1) {
      if (routeLine.current) {
        routeLine.current.setLatLngs(route);
      } else {
        routeLine.current = L.polyline(route, {
          color: '#007BA7',
          weight: 5,
          opacity: 0.88,
          dashArray: '10 6',
        }).addTo(map);
      }

      const origin = route[0];
      const dest = route[route.length - 1];

      if (!originMarker.current) {
        const originIcon = L.divIcon({
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: `<div style="width:24px;height:24px;border-radius:50%;background:#0A0A0A;border:3px solid #007BA7;display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:10px;font-family:monospace;font-weight:bold">A</div>`,
        });
        originMarker.current = L.marker(origin, { icon: originIcon }).addTo(map).bindTooltip('Origin');
      } else {
        originMarker.current.setLatLng(origin);
      }

      if (!destMarker.current) {
        const destIcon = L.divIcon({
          className: '',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:28px;height:28px;border-radius:50%;background:#FF2D92;border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-family:monospace;font-weight:bold;box-shadow:0 0 14px rgba(255,45,146,0.8)">B</div>`,
        });
        destMarker.current = L.marker(dest, { icon: destIcon }).addTo(map).bindTooltip('Destination');
      } else {
        destMarker.current.setLatLng(dest);
      }

      const nextWp = route[(routeIndex + 1) % route.length];
      const wpColor = hasHazard ? '#FF2D92' : '#007BA7';
      const wpIcon = L.divIcon({
        className: '',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:26px;height:26px;border-radius:50%;background:${wpColor}33;border:2px solid ${wpColor};display:flex;align-items:center;justify-content:center;color:${wpColor};font-size:12px;font-weight:bold;box-shadow:0 0 10px ${wpColor}66">${hasHazard ? '!' : '›'}</div>`,
      });
      if (waypointMarker.current) {
        waypointMarker.current.setLatLng(nextWp).setIcon(wpIcon);
      } else {
        waypointMarker.current = L.marker(nextWp, { icon: wpIcon }).addTo(map);
      }
      waypointMarker.current.bindTooltip(hasHazard ? hazardLabel : 'Next Waypoint');
    }

    const truckIcon = L.divIcon({
      className: '',
      iconSize: [50, 50],
      iconAnchor: [25, 25],
      html: `<div style="position:relative;width:50px;height:50px;display:flex;align-items:center;justify-content:center">
        <div style="position:absolute;inset:2px;border-radius:50%;background:${riskColor}22;border:2px solid ${riskColor};box-shadow:0 0 18px ${riskColor}88"></div>
        <div style="transform:rotate(${Math.round(heading)}deg);width:32px;height:32px;border-radius:50%;background:#0A0A0A;border:2px solid #007BA7;display:flex;align-items:center;justify-content:center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#FF2D92"><path d="M12 2L19 21L12 17L5 21L12 2Z"/></svg>
        </div>
        <div style="position:absolute;bottom:-18px;left:50%;transform:translateX(-50%);background:#0A0A0A;border:1px solid #007BA7;border-radius:4px;padding:1px 6px;font-family:monospace;font-size:9px;font-weight:bold;color:#ffffff;white-space:nowrap">${plateNumber}</div>
      </div>`,
    });

    if (truckMarker.current) {
      truckMarker.current.setLatLng([lat, lng]).setIcon(truckIcon);
    } else {
      truckMarker.current = L.marker([lat, lng], { icon: truckIcon }).addTo(map);
    }

    map.panTo([lat, lng], { animate: true, duration: 0.6 });
  }, [lat, lng, heading, route, routeIndex, riskLevel, plateNumber, hasHazard, hazardLabel]);

  return <div ref={mapRef} className="w-full h-full" />;
}

export default function DriverDisplay() {
  const { vehicles, selectedVehicleId, alerts } = useSimStore();
  const vs = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!vs) return null;
  const { vehicle, risk, road, loadCells, gps, obd, imu, route, routeIndex } = vs;

  const totalLoad = loadCells.reduce((s, c) => s + c.weight, 0);
  const loadInfo = computeLoadImbalance(loadCells);
  const statusColor = risk.level === 'critical' ? '#ef4444' : risk.level === 'warning' ? '#f59e0b' : '#22c55e';
  const StatusIcon = risk.level === 'critical' ? AlertOctagon : risk.level === 'warning' ? AlertTriangle : CheckCircle;

  const routeParts = (vehicle.route || 'Chennai Hub → Bangalore Depot').split('→').map((s) => s.trim());
  const destinationName = routeParts[1] || routeParts[0] || 'Destination';
  const originName = routeParts[0] || 'Origin';

  const totalWaypoints = Math.max(route.length, 1);
  const remainingRatio = Math.max(0.08, (totalWaypoints - (routeIndex % totalWaypoints)) / totalWaypoints);
  const remainingKm = Math.round(remainingRatio * 240);
  const effectiveSpeed = Math.max(vehicle.speed, 35);
  const etaMins = Math.round((remainingKm / effectiveSpeed) * 60);
  const etaText = `${Math.floor(etaMins / 60)}h ${etaMins % 60}m`;

  const vehicleAlert = alerts.find((a) => a.vehicleId === vehicle.id && !a.acknowledged);
  const topWarning = road.warnings[0] || risk.factors[0] || vehicleAlert?.message || 'All corridor sensors nominal — maintain safe distance';
  const hasActiveWarning = road.warnings.length > 0 || risk.factors.length > 0 || Boolean(vehicleAlert);

  const NextTurnIcon = road.nextCurve.direction === 'left' ? CornerUpLeft : road.nextCurve.direction === 'right' ? CornerUpRight : ArrowUp;

  const nextInstruction =
    road.nextCurve.direction === 'straight' ? `Continue straight on ${road.roadType}` : `Sharp ${road.nextCurve.direction} curve ahead`;

  const speak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Header title="Driver Hub" subtitle="In-vehicle infotainment, live navigation & axle load cells" />

      <div className="flex-1 relative min-h-0 overflow-hidden">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />

        <DriverNavMap
          lat={gps.lat}
          lng={gps.lng}
          heading={gps.heading}
          route={route}
          routeIndex={routeIndex}
          riskLevel={risk.level}
          plateNumber={vehicle.plateNumber}
          hasHazard={road.warnings.length > 0 || road.curvature > 0.35}
          hazardLabel={road.warnings[0] || 'Curve Ahead'}
        />

        <div className="absolute top-3 left-3 right-3 z-[1000] pointer-events-none flex flex-wrap items-center justify-between gap-2.5">
          <div className="pointer-events-auto glass rounded-2xl px-4 py-2.5 flex flex-wrap items-center gap-4 md:gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                <Flag size={16} />
              </div>
              <div>
                <div className="text-[10px] font-mono text-[var(--muted-foreground)] uppercase">Destination · from {originName}</div>
                <div className="text-sm md:text-base font-bold text-[var(--foreground)] leading-tight">{destinationName}</div>
              </div>
            </div>

            <div className="h-7 w-px bg-[var(--border)] hidden sm:block" />

            <div>
              <div className="text-[10px] font-mono text-[var(--muted-foreground)]">ETA</div>
              <div className="text-sm md:text-base font-mono font-bold text-[var(--primary)]">{etaText}</div>
            </div>

            <div>
              <div className="text-[10px] font-mono text-[var(--muted-foreground)]">REMAINING</div>
              <div className="text-sm md:text-base font-mono font-bold text-[var(--foreground)]">{remainingKm} km</div>
            </div>
          </div>

          <div className="pointer-events-auto glass rounded-2xl px-4 py-2.5 flex items-center gap-4">
            <div>
              <div className="text-[10px] font-mono text-[var(--muted-foreground)]">VEHICLE</div>
              <div className="text-xs font-mono font-bold text-[var(--primary)]">{vehicle.plateNumber}</div>
            </div>
            <div className="h-6 w-px bg-[var(--border)]" />
            <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-[var(--foreground)]">
              <Clock size={14} className="text-[var(--primary)]" />
              {clock.toLocaleTimeString('en-IN', { hour12: false })}
            </div>
          </div>
        </div>

        <div className="absolute top-24 left-3 z-[1000] w-56 md:w-64 space-y-2.5 pointer-events-auto">
          <div className="glass rounded-2xl p-4">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-[10px] font-mono text-[var(--muted-foreground)]">SPEED</div>
                <div
                  className="text-5xl font-extrabold font-mono leading-none mt-1"
                  style={{
                    color: vehicle.speed > road.speedLimit + 10 ? '#ef4444' : vehicle.speed > road.speedLimit ? '#f59e0b' : 'var(--primary)',
                  }}
                >
                  {vehicle.speed}
                </div>
                <div className="text-[11px] font-mono text-[var(--muted-foreground)] mt-1">km/h</div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="w-12 h-12 rounded-full border-4 border-red-500 bg-white text-[#0a2540] flex flex-col items-center justify-center shadow-md">
                  <span className="text-sm font-extrabold font-mono leading-none">{road.speedLimit}</span>
                  <span className="text-[7px] font-bold">MAX</span>
                </div>
                <div className="text-[10px] font-mono font-semibold text-[var(--primary)]">REC {risk.recommendedSpeed} km/h</div>
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-3 grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-xl bg-[var(--muted)]/85">
              <Gauge size={14} className="mx-auto text-[var(--primary)] mb-1" />
              <div className="text-sm font-mono font-bold text-[var(--foreground)]">{vehicle.speed === 0 ? 'P' : 'D'}</div>
              <div className="text-[9px] text-[var(--muted-foreground)]">{Math.round(obd.rpm)} rpm</div>
            </div>
            <div className="p-2 rounded-xl bg-[var(--muted)]/85">
              <Fuel size={14} className={`mx-auto mb-1 ${vehicle.fuel < 25 ? 'text-red-500' : 'text-emerald-600'}`} />
              <div className="text-sm font-mono font-bold text-[var(--foreground)]">{Math.round(vehicle.fuel)}%</div>
              <div className="text-[9px] text-[var(--muted-foreground)]">Fuel</div>
            </div>
            <div className="p-2 rounded-xl bg-[var(--muted)]/85">
              <Navigation size={14} className="mx-auto text-[var(--primary)] mb-1" />
              <div className="text-sm font-mono font-bold text-[var(--foreground)]">{(totalLoad / 1000).toFixed(1)}t</div>
              <div className="text-[9px] text-[var(--muted-foreground)]">Cargo</div>
            </div>
          </div>

          <div className="glass rounded-2xl p-2.5 flex items-center gap-2.5">
            <LorryImbalancePhoto
              src={getVehicleMedia(vehicle.id).image}
              alt={vehicle.plateNumber}
              loadCells={loadCells}
              roll={imu.roll}
              compact
              className="w-16 h-11 rounded-xl border border-[var(--border)] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <User size={11} className="text-[var(--primary)] shrink-0" />
                <span className="text-xs font-bold text-[var(--foreground)] truncate">{vehicle.driver}</span>
              </div>
              <div className="text-[10px] text-[var(--muted-foreground)] truncate">{road.roadType}</div>
            </div>
          </div>
        </div>

        <div className="hidden md:flex flex-col gap-2.5 absolute top-24 right-3 z-[1000] w-72 pointer-events-auto">
          <div className="glass rounded-2xl p-3.5 border-l-4 border-l-[var(--primary)]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                <NextTurnIcon size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-mono text-[var(--primary)] uppercase font-semibold">Next Instruction</div>
                <div className="text-lg font-extrabold font-mono text-[var(--foreground)] leading-tight">{road.nextCurve.distance.toFixed(0)} m</div>
                <div className="text-xs text-[var(--foreground)] font-medium truncate">{nextInstruction}</div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] font-mono text-[var(--muted-foreground)]">
              <span>Radius {road.nextCurve.radius.toFixed(0)}m</span>
              <span className="text-[var(--primary)] font-semibold">Target {risk.recommendedSpeed} km/h</span>
            </div>
          </div>

          <div className="glass rounded-2xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <Scale size={13} className="text-[var(--primary)]" />
                <span className="text-[10px] font-mono font-bold text-[var(--foreground)] tracking-wider">LOAD CELLS (FL/FR/RL/RR)</span>
              </div>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full" style={{ background: `${loadInfo.statusColor}22`, color: loadInfo.statusColor }}>
                {loadInfo.imbalancePct > 8
                  ? `${loadInfo.heavySide === 'left' ? '← LEFT' : '→ RIGHT'} ${loadInfo.imbalancePct.toFixed(1)}%`
                  : 'BALANCED'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {loadCells.map((cell) => {
                const cColor = cell.status === 'critical' ? '#ef4444' : cell.status === 'warning' ? '#f59e0b' : '#22c55e';
                return (
                  <div key={cell.id} className="p-2 rounded-xl bg-[var(--muted)]/85 border" style={{ borderColor: `${cColor}50` }}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-[10px] font-semibold text-[var(--foreground)]">{cell.label}</span>
                      <span className="w-2 h-2 rounded-full" style={{ background: cColor }} />
                    </div>
                    <div className="text-sm font-mono font-extrabold leading-tight" style={{ color: cColor }}>
                      {cell.weight.toLocaleString()} <span className="text-[9px] font-normal text-[var(--muted-foreground)]">kg</span>
                    </div>
                    <div className="mt-1 progress-bar h-1.5">
                      <div className="h-full rounded-full" style={{ width: `${cell.percentage}%`, background: cColor }} />
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-[var(--muted-foreground)] mt-0.5">
                      <span>{cell.id.toUpperCase()}</span>
                      <span>{cell.percentage.toFixed(0)}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="absolute bottom-3 left-3 right-3 z-[1000] pointer-events-none">
          <div className="pointer-events-auto glass rounded-2xl p-3 md:p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <motion.div
              animate={{ borderColor: `${statusColor}88` }}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 shrink-0"
              style={{ background: `${statusColor}18` }}
            >
              <StatusIcon size={24} style={{ color: statusColor }} />
              <div>
                <div className="text-[10px] font-mono text-[var(--muted-foreground)]">RISK STATUS</div>
                <div className="text-base font-extrabold font-mono leading-tight" style={{ color: statusColor }}>
                  {risk.level.toUpperCase()} · {risk.overall}%
                </div>
              </div>
            </motion.div>

            <div className="grid grid-cols-4 gap-1.5 md:hidden">
              {loadCells.map((cell) => {
                const cColor = cell.status === 'critical' ? '#ef4444' : cell.status === 'warning' ? '#f59e0b' : '#22c55e';
                return (
                  <div key={cell.id} className="px-2 py-1 rounded-lg bg-[var(--muted)] text-center border border-[var(--border)]">
                    <div className="text-[8px] font-mono text-[var(--muted-foreground)]">{cell.label}</div>
                    <div className="text-[10px] font-mono font-bold" style={{ color: cColor }}>
                      {(cell.weight / 1000).toFixed(1)}t
                    </div>
                  </div>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={topWarning}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`flex-1 flex items-center gap-2.5 px-4 py-2.5 rounded-xl border ${
                  hasActiveWarning ? 'bg-amber-500/15 border-amber-500/40' : 'bg-[var(--muted)]/85 border-[var(--border)]'
                }`}
              >
                <AlertTriangle size={18} className={hasActiveWarning ? 'text-amber-500 shrink-0' : 'text-[var(--primary)] shrink-0'} />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase text-[var(--muted-foreground)]">
                    {hasActiveWarning ? 'Active Advisory' : 'Corridor Status'}
                  </div>
                  <div className="text-xs md:text-sm font-semibold truncate text-[var(--foreground)]">{topWarning}</div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() =>
                  speak(
                    `${risk.level} status. Speed ${vehicle.speed} kilometers per hour. Front left ${Math.round(loadInfo.fl)} kilograms, front right ${Math.round(loadInfo.fr)} kilograms, rear left ${Math.round(loadInfo.rl)} kilograms, rear right ${Math.round(loadInfo.rr)} kilograms. ${topWarning}`
                  )
                }
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#007BA7] to-[#0094c6] text-white font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Volume2 size={18} /> Voice Status
              </button>
              <button
                onClick={() => speak('SOS Emergency. Driver requesting immediate assistance. Please send help.')}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FF2D92]/20 border-2 border-[#FF2D92]/70 text-[#FF2D92] font-bold text-sm hover:bg-[#FF2D92]/30 transition-colors cursor-pointer"
              >
                <Phone size={18} /> SOS
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
