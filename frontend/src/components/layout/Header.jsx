import { motion } from 'framer-motion';
import { Bell, Sun, Moon, Search, Wifi, Clock, Truck } from 'lucide-react';
import { useAuthStore, useThemeStore, useSimStore } from '../../stores/appStore';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Header({ title, subtitle }) {
  const { user } = useAuthStore();
  const { mode, set: setTheme } = useThemeStore();
  const isLight = mode === 'light';
  const { alerts, tick, vehicles, selectedVehicleId, selectVehicle, backendConnected } = useSimStore();
  const [time, setTime] = useState(new Date());
  const navigate = useNavigate();
  const unacked = alerts.filter((a) => !a.acknowledged).length;
  const vsArr = Object.values(vehicles);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header
      className={`h-16 border-b border-[var(--border)] flex items-center px-6 gap-4 shrink-0 z-30 ${
        isLight ? 'bg-white' : 'bg-[var(--card)] backdrop-blur-xl'
      }`}
    >
      <div className="flex-1 min-w-0 space-y-0.5">
        <h1 className="text-[18px] font-bold text-[var(--foreground)] truncate tracking-[-0.02em] leading-snug">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[12px] text-[var(--muted-foreground)] truncate leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {vsArr.length > 0 && (
        <div
          className={`hidden xl:flex items-center gap-2 border border-[var(--border)] rounded-xl px-3 py-1.5 ${
            isLight ? 'bg-white shadow-2xs' : 'bg-[var(--muted)]'
          }`}
        >
          <Truck size={13} className="text-[var(--primary)] shrink-0" />
          <select
            value={selectedVehicleId}
            onChange={(e) => selectVehicle(e.target.value)}
            aria-label="Active vehicle"
            className="bg-transparent text-[12px] font-mono font-semibold text-[var(--foreground)] focus:outline-none cursor-pointer"
          >
            {vsArr.map((vs) => (
              <option
                key={vs.vehicle.id}
                value={vs.vehicle.id}
                style={{ background: 'var(--card-solid)', color: 'var(--foreground)' }}
              >
                {vs.vehicle.plateNumber} · {vs.vehicle.speed} km/h
              </option>
            ))}
          </select>
        </div>
      )}

      <div
        className={`hidden md:flex items-center gap-2.5 border border-[var(--border)] rounded-xl px-3.5 py-1.5 text-[12px] text-[var(--muted-foreground)] w-48 ${
          isLight ? 'bg-white shadow-2xs' : 'bg-[var(--muted)]'
        }`}
      >
        <Search size={13} />
        <span>Quick search...</span>
      </div>

      <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sand-glow)] border border-[var(--border)] text-[11px] font-mono text-[var(--primary)]">
        <motion.div
          animate={{ scale: [1, 1.35, 1] }}
          transition={{ repeat: Infinity, duration: 1 }}
          className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
        />
        T+{tick}s
      </div>

      <div className="hidden lg:flex items-center gap-1.5 text-[12px] font-mono text-[var(--muted-foreground)]">
        <Clock size={12} />
        {time.toLocaleTimeString('en-IN', { hour12: false })}
      </div>

      <div
        title={backendConnected ? 'Connected to backend SSE stream' : 'Local telemetry fallback'}
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
          backendConnected
            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500'
            : 'bg-amber-500/10 border-amber-500/25 text-amber-500'
        }`}
      >
        <Wifi size={13} />
        <span className="text-[10px] font-mono font-semibold hidden lg:block">
          {backendConnected ? 'API LIVE' : 'LOCAL'}
        </span>
      </div>

      <div className="flex items-center p-0.5 rounded-xl bg-[var(--muted)] border border-[var(--border)]" role="group" aria-label="Theme mode">
        <button
          onClick={() => setTheme('light')}
          title="Light Mode"
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
            mode === 'light'
              ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
          }`}
        >
          <Sun size={13} />
          <span className="hidden sm:inline">Light</span>
        </button>
        <button
          onClick={() => setTheme('dark')}
          title="Dark Mode"
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all ${
            mode === 'dark'
              ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
          }`}
        >
          <Moon size={13} />
          <span className="hidden sm:inline">Dark</span>
        </button>
      </div>

      <button
        onClick={() => navigate('/alerts')}
        title="View Alert Center"
        className="relative w-8 h-8 rounded-xl bg-[var(--muted)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--border-strong)] transition-colors"
      >
        <Bell size={15} />
        {unacked > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF2D92] text-white text-[9px] font-bold flex items-center justify-center"
          >
            {unacked > 9 ? '9+' : unacked}
          </motion.span>
        )}
      </button>

      {user && (
        <button
          onClick={() => navigate('/settings')}
          title={`${user.name} (${user.role.replace('_', ' ')})`}
          className={`w-8 h-8 rounded-xl flex items-center justify-center text-[12px] font-bold text-white cursor-pointer shadow-sm hover:opacity-90 transition-opacity ${
            isLight
              ? 'bg-gradient-to-br from-[#2EB8AC] to-[#4F46E5]'
              : 'bg-gradient-to-br from-[#007BA7] to-[#FF2D92]'
          }`}
        >
          {user.avatar}
        </button>
      )}
    </header>
  );
}
