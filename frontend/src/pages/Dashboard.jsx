import { motion } from 'framer-motion';
import {
  Truck,
  AlertTriangle,
  Shield,
  TrendingUp,
  TrendingDown,
  MapPin,
  Package,
  Camera,
  Gauge,
  Warehouse as WarehouseIcon,
  ArrowUpRight,
  Navigation,
  Fuel,
} from 'lucide-react';
import { useSimStore, useThemeStore } from '../stores/appStore';
import Header from '../components/layout/Header';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getVehicleMedia, SCENE_MEDIA } from '../data/fleetMedia';
import LorryImbalancePhoto, { computeLoadImbalance } from '../components/LorryImbalancePhoto';
import { formatTime } from '../utils/formatters';

function StatCard({ title, value, sub, icon: Icon, color, trend, isLight }) {
  const displayColor = isLight ? '#4F46E5' : color;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="cs-card relative overflow-hidden hover:border-[var(--border-strong)]"
    >
      {!isLight && (
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ background: `radial-gradient(circle at top right, ${color}, transparent 68%)` }}
        />
      )}
      <div className="flex items-start justify-between mb-3.5 relative z-10">
        {isLight ? (
          <div className="text-[13px] font-medium text-[var(--muted-foreground)] tracking-[0.005em]">{title}</div>
        ) : (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}22` }}>
            <Icon size={19} style={{ color }} />
          </div>
        )}
        {trend !== undefined && (
          <div
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono ${
              trend >= 0 ? 'bg-emerald-500/12 text-emerald-600' : 'bg-rose-500/12 text-rose-500'
            }`}
          >
            {trend >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div
        className="text-[28px] font-bold font-mono relative z-10 leading-tight tracking-tight"
        style={isLight ? { color: displayColor } : undefined}
      >
        {value}
      </div>
      {!isLight && (
        <div className="text-[12px] font-medium text-[var(--muted-foreground)] mt-1 relative z-10">{title}</div>
      )}
      {sub && (
        <div
          className="text-[11.5px] font-medium mt-2 relative z-10 leading-relaxed"
          style={{ color: isLight ? 'var(--muted-foreground)' : color }}
        >
          {sub}
        </div>
      )}
    </motion.div>
  );
}

function RiskBadge({ level }) {
  const map = {
    safe: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    warning: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    critical: 'text-red-400 bg-red-500/15 border-red-500/30',
  };
  return (
    <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${map[level] || map.safe}`}>
      {level.toUpperCase()}
    </span>
  );
}

const FAKE_CHART = Array.from({ length: 24 }, (_, i) => ({
  h: `${i.toString().padStart(2, '0')}:00`,
  risk: Math.round(22 + Math.sin(i * 0.5) * 14 + ((i * 7) % 9)),
  load: Math.round(72 + Math.sin(i * 0.3) * 12 + ((i * 3) % 6)),
}));

const DEFAULT_TRIPS = [
  { id: 'T-2847', vehicle: 'TN-01-AB-1234', vId: 'v1', driver: 'Rajesh Kumar', origin: 'Chennai', dest: 'Bangalore', eta: '4h 20m', status: 'active', progress: 65 },
  { id: 'T-2848', vehicle: 'TN-02-CD-5678', vId: 'v2', driver: 'Suresh Patel', origin: 'Chennai', dest: 'Hyderabad', eta: '6h 10m', status: 'active', progress: 32 },
  { id: 'T-2846', vehicle: 'AP-05-IJ-7890', vId: 'v5', driver: 'Ramesh Babu', origin: 'Hyderabad', dest: 'Vijayawada', eta: '1h 45m', status: 'active', progress: 80 },
  { id: 'T-2845', vehicle: 'KA-03-EF-9012', vId: 'v3', driver: 'Anand Singh', origin: 'Bangalore', dest: 'Pune', eta: '—', status: 'idle', progress: 0 },
];

export default function Dashboard() {
  const { vehicles, alerts, weather, trips, selectVehicle, selectedVehicleId } = useSimStore();
  const { mode } = useThemeStore();
  const navigate = useNavigate();
  const vsArr = useMemo(() => Object.values(vehicles), [vehicles]);

  const online = vsArr.filter((v) => v.vehicle.status === 'online').length;
  const critAlerts = alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;
  const avgRisk = vsArr.length ? Math.round(vsArr.reduce((s, v) => s + v.risk.overall, 0) / vsArr.length) : 0;
  const totalLoad = vsArr.length
    ? Math.round(vsArr.reduce((s, v) => s + v.loadCells.reduce((ls, c) => ls + c.weight, 0), 0))
    : 0;

  const flagship = vehicles[selectedVehicleId] || vsArr[0];
  const heroImage = mode === 'dark' ? SCENE_MEDIA.bgDark : SCENE_MEDIA.bgLight;
  const isLight = mode === 'light';
  const activeTrips = trips && trips.length > 0 ? trips : DEFAULT_TRIPS;

  const VISUAL_MODULES = [
    {
      title: 'Camera AI & Lane Vision',
      subtitle: 'YOLO11 + UFLD live highway inference',
      image: SCENE_MEDIA.dashcam,
      badge: '24 FPS ACTIVE',
      icon: Camera,
      to: '/camera',
      color: '#007BA7',
    },
    {
      title: 'Driver Hub Infotainment',
      subtitle: 'Live map, FL/FR/RL/RR load cells & voice',
      image: SCENE_MEDIA.driverCabin,
      badge: 'CABIN LINKED',
      icon: Gauge,
      to: '/driver',
      color: '#22c55e',
    },
    {
      title: 'Warehouse Loading Bay',
      subtitle: 'Smart pallet allocation & axle balancing',
      image: SCENE_MEDIA.warehouse,
      badge: 'DOCK #4 ACTIVE',
      icon: WarehouseIcon,
      to: '/warehouse',
      color: '#FF2D92',
    },
  ];

  const inspectVehicle = (id) => {
    selectVehicle(id);
    navigate('/fleet');
  };

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Operations Dashboard"
        subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative rounded-2xl overflow-hidden border border-[var(--border)] shadow-sm min-h-[215px] flex items-end"
        >
          <LorryImbalancePhoto
            src={heroImage}
            alt="CargoSense Commercial Lorry Highway Operations"
            loadCells={flagship?.loadCells}
            roll={flagship?.imu.roll || 0}
            hideBadge
            className="absolute inset-0 w-full h-full"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                mode === 'dark'
                  ? 'linear-gradient(90deg, rgba(10,10,10,0.94) 0%, rgba(0,123,167,0.40) 55%, rgba(10,10,10,0.45) 100%)'
                  : 'linear-gradient(90deg, rgba(10,10,10,0.88) 0%, rgba(0,123,167,0.58) 55%, rgba(10,10,10,0.25) 100%)',
            }}
          />
          <div className="relative z-10 w-full p-6 flex flex-col md:flex-row md:items-end justify-between gap-5 text-white">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#007BA7]/30 border border-[#FF2D92]/45 text-[11px] font-mono text-white mb-3 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-[#FF2D92] animate-pulse" />
                LIVE CORRIDOR TELEMETRY · {online} OF {vsArr.length} LORRIES ON ROAD
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Real-Time Lorry Fleet Command</h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="px-3.5 py-2 rounded-xl bg-[#0A0A0A]/80 backdrop-blur-md border border-[#007BA7]/40">
                <div className="text-[10px] font-mono text-[#7ecce8]">CORRIDOR WEATHER</div>
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <span>{weather.icon}</span>
                  <span>
                    {Math.round(weather.temperature)}°C · {weather.condition}
                  </span>
                </div>
              </div>
              <button
                onClick={() => navigate('/fleet')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity cursor-pointer ${
                  isLight
                    ? 'bg-[#4F46E5]'
                    : 'bg-gradient-to-r from-[#007BA7] to-[#FF2D92] shadow-lg shadow-[#FF2D92]/25'
                }`}
              >
                <Navigation size={14} /> Inspect Live Lorry <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard isLight={isLight} title="Lorries Online" value={`${online}/${vsArr.length}`} icon={Truck} color="#007BA7" trend={12} sub="Active highway corridors" />
          <StatCard isLight={isLight} title="Critical Alerts" value={critAlerts} icon={AlertTriangle} color="#FF2D92" trend={-8} sub={critAlerts > 0 ? `${critAlerts} require review` : 'All systems nominal'} />
          <StatCard
            isLight={isLight}
            title="Avg Fleet Risk"
            value={`${avgRisk}%`}
            icon={Shield}
            color={avgRisk > 70 ? '#ef4444' : avgRisk > 40 ? '#f59e0b' : '#22c55e'}
            trend={-5}
            sub={avgRisk > 70 ? 'Critical threshold' : avgRisk > 40 ? 'Moderate watch' : 'Healthy stability'}
          />
          <StatCard isLight={isLight} title="Total Active Cargo" value={`${(totalLoad / 1000).toFixed(1)}t`} icon={Package} color="#007BA7" trend={3} sub="Load cells calibrated" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--foreground)]">Live Fleet Lorries — Real-Time Cargo Balance</h3>
              <p className="text-[11px] text-[var(--muted-foreground)]">Live FL/FR/RL/RR load shift &amp; roll tilt visible on every lorry photo</p>
            </div>
            <button
              onClick={() => navigate('/map')}
              className="text-[11px] font-mono text-[var(--primary)] hover:underline flex items-center gap-1 cursor-pointer font-semibold"
            >
              <MapPin size={12} /> Open Live GPS Map
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vsArr.map((vs, i) => {
              const media = getVehicleMedia(vs.vehicle.id);
              const isSelected = vs.vehicle.id === selectedVehicleId;
              const riskColor = vs.risk.level === 'critical' ? '#ef4444' : vs.risk.level === 'warning' ? '#f59e0b' : '#22c55e';
              const imb = computeLoadImbalance(vs.loadCells);
              return (
                <motion.div
                  key={vs.vehicle.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => inspectVehicle(vs.vehicle.id)}
                  className={`cs-card p-0 overflow-hidden cursor-pointer group hover:-translate-y-0.5 transition-all ${
                    isSelected ? 'ring-2 ring-[var(--primary)] border-[var(--border-strong)]' : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="relative h-44 w-full overflow-hidden">
                    <LorryImbalancePhoto
                      src={media.image}
                      alt={`${vs.vehicle.model} ${vs.vehicle.plateNumber}`}
                      loadCells={vs.loadCells}
                      roll={vs.imu.roll}
                      hideBadge
                      className="w-full h-full"
                      imgClassName="group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0A0A0A]/80 backdrop-blur-md border border-[#007BA7]/40">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          vs.vehicle.status === 'online' ? 'bg-emerald-400 animate-pulse' : vs.vehicle.status === 'idle' ? 'bg-amber-400' : 'bg-red-400'
                        }`}
                      />
                      <span className="text-[10px] font-mono text-white uppercase">
                        {vs.esp32Synced
                          ? vs.esp32Status?.stale || !vs.esp32Status?.connected
                            ? 'ESP32 STALE'
                            : 'ESP32 LIVE'
                          : vs.vehicle.status}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between text-white pointer-events-none">
                      <div>
                        <div className="text-base font-bold font-mono tracking-tight">{vs.vehicle.plateNumber}</div>
                        <div className="text-[11px] text-slate-200">
                          {vs.vehicle.model} · {vs.vehicle.driver}
                        </div>
                      </div>
                      <ArrowUpRight size={16} className="text-[#FF2D92] opacity-90 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="grid grid-cols-3 gap-2 text-center mb-3">
                      {[
                        { label: 'Speed', value: `${vs.vehicle.speed}`, unit: 'km/h', color: '#007BA7' },
                        { label: 'Imbalance', value: `${imb.imbalancePct.toFixed(0)}`, unit: '%', color: imb.statusColor },
                        { label: 'Risk', value: `${vs.risk.overall}`, unit: '%', color: riskColor },
                      ].map((m) => (
                        <div key={m.label} className="bg-[var(--muted)] rounded-xl py-2 px-1 border border-[var(--border)]/60">
                          <div className="text-base font-bold font-mono" style={{ color: m.color }}>
                            {m.value}
                            <span className="text-[10px] ml-0.5">{m.unit}</span>
                          </div>
                          <div className="text-[10px] text-[var(--muted-foreground)]">{m.label}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] truncate">
                        <MapPin size={12} className="text-[var(--primary)] shrink-0" />
                        <span className="truncate">{vs.vehicle.route || 'Depot Standby'}</span>
                      </div>
                      <RiskBadge level={vs.risk.level} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-[var(--foreground)] mb-3">Visual Intelligence Modules</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {VISUAL_MODULES.map((mod) => (
              <div
                key={mod.title}
                onClick={() => navigate(mod.to)}
                className="cs-card p-0 overflow-hidden cursor-pointer group hover:border-[var(--border-strong)]"
              >
                <div className="relative h-32 overflow-hidden">
                  <img
                    src={mod.image}
                    alt={mod.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-semibold text-white bg-black/55 backdrop-blur-md border border-white/15">
                    {mod.badge}
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2.5 text-white">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${mod.color}66` }}>
                      <mod.icon size={16} className="text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{mod.title}</div>
                      <div className="text-[10px] text-slate-200/85 truncate">{mod.subtitle}</div>
                    </div>
                    <ArrowUpRight size={15} className="shrink-0 opacity-80" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 cs-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--foreground)]">Fleet Risk &amp; Load Trend</h3>
                <p className="text-[11px] text-[var(--muted-foreground)]">24-hour continuous corridor telemetry</p>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[var(--foreground)]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: isLight ? '#2EB8AC' : '#FF2D92' }} />Risk %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: isLight ? '#4F46E5' : '#007BA7' }} />Load %
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={FAKE_CHART}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isLight ? '#2EB8AC' : '#FF2D92'} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={isLight ? '#2EB8AC' : '#FF2D92'} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="loadGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isLight ? '#4F46E5' : '#007BA7'} stopOpacity={0.34} />
                    <stop offset="95%" stopColor={isLight ? '#4F46E5' : '#007BA7'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="h" tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} interval={3} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--chart-tick)' }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--card-solid)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: 'var(--foreground)',
                  }}
                />
                <Area type="monotone" dataKey="risk" stroke={isLight ? '#2EB8AC' : '#FF2D92'} fill="url(#riskGrad)" strokeWidth={2.2} dot={false} />
                <Area type="monotone" dataKey="load" stroke={isLight ? '#4F46E5' : '#007BA7'} fill="url(#loadGrad)" strokeWidth={2.2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4">
            <div className="cs-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[var(--foreground)]">Corridor Weather</span>
                <span className="text-[11px] text-[var(--muted-foreground)]">Chennai Highway</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{weather.icon}</span>
                <div>
                  <div className="text-2xl font-bold text-[var(--foreground)] font-mono">{Math.round(weather.temperature)}°C</div>
                  <div className="text-[12px] font-medium text-[var(--foreground)]">{weather.condition}</div>
                  <div className="text-[11px] text-[var(--muted-foreground)]">
                    Wind {Math.round(weather.windSpeed)} km/h · Humidity {Math.round(weather.humidity)}%
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-[var(--border)]">
                <div className="text-[10px] font-mono text-[var(--muted-foreground)]">
                  VISIBILITY: {(weather.visibility / 1000).toFixed(1)} km · PRECIP: {weather.precipitation.toFixed(1)} mm
                </div>
              </div>
            </div>

            <div className="cs-card">
              <h3 className="text-xs font-bold text-[var(--foreground)] mb-3">Vehicle Health Summary</h3>
              <div className="space-y-2.5">
                {vsArr.slice(0, 4).map((vs) => {
                  const media = getVehicleMedia(vs.vehicle.id);
                  return (
                    <div
                      key={vs.vehicle.id}
                      onClick={() => inspectVehicle(vs.vehicle.id)}
                      className="flex items-center gap-2.5 cursor-pointer hover:bg-[var(--muted)] p-1.5 -mx-1.5 rounded-xl transition-colors"
                    >
                      <LorryImbalancePhoto
                        src={media.image}
                        alt={vs.vehicle.plateNumber}
                        loadCells={vs.loadCells}
                        roll={vs.imu.roll}
                        compact
                        hideBadge
                        className="w-11 h-8 rounded-lg shrink-0 border border-[var(--border)]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] text-[var(--foreground)] truncate font-mono font-semibold">{vs.vehicle.plateNumber}</div>
                        <div className="text-[10px] text-[var(--muted-foreground)] truncate">{vs.vehicle.driver}</div>
                      </div>
                      <RiskBadge level={vs.risk.level} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 cs-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--foreground)]">Active Corridor Trips</h3>
              <span className="text-[11px] text-[var(--primary)] font-mono font-semibold">
                {activeTrips.filter((t) => t.status === 'active').length} ACTIVE
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-[var(--muted-foreground)] border-b border-[var(--border)]">
                    {['Trip ID', 'Lorry', 'Driver', 'Route', 'Progress', 'ETA', 'Status'].map((h) => (
                      <th key={h} className="text-left pb-2.5 pr-4 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeTrips.map((trip) => {
                    const tripVs = vehicles[trip.vId];
                    return (
                      <tr
                        key={trip.id}
                        onClick={() => inspectVehicle(trip.vId)}
                        className="border-b border-[var(--border)]/50 hover:bg-[var(--muted)]/70 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 pr-4 font-mono text-[var(--primary)] font-semibold">{trip.id}</td>
                        <td className="pr-4 font-mono text-[11px] flex items-center gap-2 py-2.5">
                          <LorryImbalancePhoto
                            src={getVehicleMedia(trip.vId).image}
                            alt={trip.vehicle}
                            loadCells={tripVs?.loadCells}
                            roll={tripVs?.imu.roll || 0}
                            compact
                            hideBadge
                            className="w-10 h-6 rounded border border-[var(--border)] shrink-0"
                          />
                          {trip.vehicle}
                        </td>
                        <td className="pr-4">{trip.driver}</td>
                        <td className="pr-4">
                          <span className="flex items-center gap-1">
                            {trip.origin} <span className="text-[var(--muted-foreground)]">→</span> {trip.dest}
                          </span>
                        </td>
                        <td className="pr-4 w-32">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 progress-bar">
                              <div
                                className="progress-bar-fill"
                                style={{ width: `${trip.progress}%`, background: trip.progress > 70 ? '#22c55e' : '#007BA7' }}
                              />
                            </div>
                            <span className="text-[10px] font-mono w-8">{trip.progress}%</span>
                          </div>
                        </td>
                        <td className="pr-4 font-mono text-[var(--muted-foreground)]">{trip.eta}</td>
                        <td>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${
                              trip.status === 'active' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'
                            }`}
                          >
                            {trip.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cs-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[var(--foreground)]">Recent Alerts</h3>
              <button onClick={() => navigate('/alerts')} className="text-[11px] font-mono text-[var(--primary)] hover:underline cursor-pointer">
                View All
              </button>
            </div>
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-[var(--muted-foreground)] text-sm">
                <Fuel size={24} className="mx-auto mb-2 opacity-40" />
                No active alerts — fleet operating smoothly
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="flex items-start gap-3 p-3 rounded-xl bg-[var(--muted)] border border-[var(--border)]/60">
                    <div
                      className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        alert.severity === 'critical' ? 'bg-red-500' : alert.severity === 'warning' ? 'bg-amber-500' : 'bg-sky-500'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] text-[var(--foreground)] font-medium">{alert.message}</div>
                      <div className="text-[10px] text-[var(--muted-foreground)] mt-0.5 font-mono">
                        {alert.vehicle} · {formatTime(alert.timestamp)}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded shrink-0 ${
                        alert.severity === 'critical' ? 'bg-red-500/15 text-red-500' : 'bg-amber-500/15 text-amber-600'
                      }`}
                    >
                      {alert.severity.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
