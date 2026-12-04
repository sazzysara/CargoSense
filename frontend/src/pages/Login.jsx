import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, Eye, EyeOff, Sun, Moon, AlertCircle, Zap, Truck, CheckCircle2 } from 'lucide-react';
import { useAuthStore, useThemeStore } from '../stores/appStore';
import { SCENE_MEDIA } from '../data/fleetMedia';
import LorryImbalancePhoto from '../components/LorryImbalancePhoto';
import { toast } from 'sonner';

const DEMO_ACCOUNTS = [
  { email: 'admin@cargosense.io', role: 'Admin', color: '#FF2D92' },
  { email: 'fleet@cargosense.io', role: 'Fleet Manager', color: '#007BA7' },
  { email: 'driver@cargosense.io', role: 'Driver', color: '#16a34a' },
  { email: 'warehouse@cargosense.io', role: 'Warehouse', color: '#d97706' },
  { email: 'supervisor@cargosense.io', role: 'Supervisor', color: '#2563eb' },
];

const FLEET_PREVIEWS = [
  {
    img: '/images/truck-v1.jpg',
    label: 'Tata Prima 4928.S',
    tag: 'Left Heavy 13%',
    loadCells: [
      { id: 'fl', label: 'FL', weight: 9600, maxWeight: 12000, percentage: 80, status: 'warning' },
      { id: 'fr', label: 'FR', weight: 6800, maxWeight: 12000, percentage: 56, status: 'safe' },
      { id: 'rl', label: 'RL', weight: 9900, maxWeight: 12000, percentage: 82, status: 'warning' },
      { id: 'rr', label: 'RR', weight: 7100, maxWeight: 12000, percentage: 59, status: 'safe' },
    ],
    roll: -6,
  },
  {
    img: '/images/truck-v2.jpg',
    label: 'Ashok Leyland 3516',
    tag: 'Right Heavy 19%',
    loadCells: [
      { id: 'fl', label: 'FL', weight: 6400, maxWeight: 12000, percentage: 53, status: 'safe' },
      { id: 'fr', label: 'FR', weight: 10900, maxWeight: 12000, percentage: 91, status: 'critical' },
      { id: 'rl', label: 'RL', weight: 6900, maxWeight: 12000, percentage: 57, status: 'safe' },
      { id: 'rr', label: 'RR', weight: 11200, maxWeight: 12000, percentage: 93, status: 'critical' },
    ],
    roll: 10,
  },
  {
    img: '/images/truck-v4.jpg',
    label: 'Volvo FH16 540',
    tag: 'Balanced 2%',
    loadCells: [
      { id: 'fl', label: 'FL', weight: 7800, maxWeight: 12000, percentage: 65, status: 'safe' },
      { id: 'fr', label: 'FR', weight: 7600, maxWeight: 12000, percentage: 63, status: 'safe' },
      { id: 'rl', label: 'RL', weight: 8100, maxWeight: 12000, percentage: 67, status: 'safe' },
      { id: 'rr', label: 'RR', weight: 7900, maxWeight: 12000, percentage: 65, status: 'safe' },
    ],
    roll: 1,
  },
  {
    img: '/images/truck-v5.jpg',
    label: 'Tata Signa 4825',
    tag: 'Left Heavy 11%',
    loadCells: [
      { id: 'fl', label: 'FL', weight: 9300, maxWeight: 12000, percentage: 77, status: 'warning' },
      { id: 'fr', label: 'FR', weight: 7100, maxWeight: 12000, percentage: 59, status: 'safe' },
      { id: 'rl', label: 'RL', weight: 9500, maxWeight: 12000, percentage: 79, status: 'warning' },
      { id: 'rr', label: 'RR', weight: 7400, maxWeight: 12000, percentage: 61, status: 'safe' },
    ],
    roll: -5,
  },
];

export default function Login() {
  const [email, setEmail] = useState('admin@cargosense.io');
  const [password, setPassword] = useState('demo1234');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, loginWithGoogle, loginWithMicrosoft } = useAuthStore();
  const { mode, set: setTheme } = useThemeStore();
  const navigate = useNavigate();

  const heroBg = mode === 'dark' ? SCENE_MEDIA.bgDark : SCENE_MEDIA.bgLight;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome to CargoSense Fleet Intelligence!');
      navigate('/');
    } catch {
      setError('Invalid credentials. Try a demo account below.');
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = async (provider) => {
    setLoading(true);
    try {
      if (provider === 'google') await loginWithGoogle();
      else await loginWithMicrosoft();
      toast.success('Signed in successfully!');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex overflow-hidden">
      <div
        className="fixed inset-0 bg-cover bg-center transition-all duration-500 scale-[1.02]"
        style={{ backgroundImage: `url(${heroBg})` }}
      />
      <div
        className="fixed inset-0 transition-all duration-300"
        style={{
          background:
            mode === 'dark'
              ? 'linear-gradient(120deg, rgba(10, 10, 10, 0.90) 0%, rgba(0, 123, 167, 0.28) 52%, rgba(10, 10, 10, 0.94) 100%)'
              : 'linear-gradient(120deg, rgba(10, 10, 10, 0.78) 0%, rgba(0, 123, 167, 0.52) 48%, rgba(242, 246, 249, 0.94) 100%)',
        }}
      />

      <div className="hidden lg:flex flex-col justify-between w-[56%] relative z-10 p-12 text-white">
        <div>
          <div className="flex items-center gap-3.5 mb-12">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007BA7] to-[#FF2D92] flex items-center justify-center glow-sand shadow-lg">
              <Shield size={22} className="text-white" />
            </div>
            <div>
              <div className="text-2xl font-bold tracking-tight text-white">CargoSense</div>
              <div className="text-[11px] text-[#7ecce8] font-mono tracking-wider">ENTERPRISE FLEET AI · v2.4</div>
            </div>
            <div className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0A0A0A]/80 backdrop-blur-md border border-[#007BA7]/45 text-[11px] font-mono text-white">
              <span className="w-2 h-2 rounded-full bg-[#FF2D92] animate-pulse" />
              TELEMETRY STREAM READY
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#007BA7]/25 border border-[#FF2D92]/45 text-white text-[11px] font-mono mb-5 backdrop-blur-md">
              <Truck size={12} className="text-[#FF2D92]" /> COMMERCIAL LORRY SAFETY &amp; LOAD INTELLIGENCE
            </div>
            <h1 className="text-4xl xl:text-5xl font-extrabold mb-4 leading-[1.12] tracking-tight drop-shadow-sm text-white">
              Next-Gen Heavy<br />
              <span className="bg-gradient-to-r from-[#29a8d8] via-white to-[#FF2D92] bg-clip-text text-transparent">
                Commercial Lorry
              </span><br />
              Safety Platform
            </h1>
            <p className="text-slate-200/90 text-base leading-relaxed max-w-lg mb-8">
              Real-time axle load balancing, AI dashcam vision, 3D digital twin telemetry, and predictive rollover protection across your entire logistics fleet.
            </p>
          </motion.div>

          <div className="grid grid-cols-4 gap-3 max-w-xl">
            {FLEET_PREVIEWS.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + idx * 0.08 }}
                className="group relative rounded-xl overflow-hidden border border-[#007BA7]/40 bg-[#0A0A0A]/70 backdrop-blur-md shadow-lg"
              >
                <LorryImbalancePhoto
                  src={item.img}
                  alt={item.label}
                  loadCells={item.loadCells}
                  roll={item.roll}
                  compact
                  className="h-20 w-full"
                  imgClassName="group-hover:scale-110"
                />
                <div className="p-2 bg-[#0A0A0A]/90 backdrop-blur-md">
                  <div className="text-[10px] font-semibold text-white truncate">{item.label}</div>
                  <div className="text-[9px] font-mono text-[#7ecce8]">{item.tag}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 max-w-xl">
          {[
            { label: 'Lorries Monitored', value: '2,847+', sub: 'Live 1s telemetry' },
            { label: 'Accidents Prevented', value: '1,200+', sub: 'AI rollover guard' },
            { label: 'Fleet Efficiency', value: '+34%', sub: 'Balanced axle loads' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.08 }}
              className="rounded-2xl p-4 border border-[#007BA7]/35 bg-[#0A0A0A]/75 backdrop-blur-xl"
            >
              <div className="text-2xl font-bold text-white font-mono">{stat.value}</div>
              <div className="text-[11px] font-medium text-[#FF2D92] mt-0.5">{stat.label}</div>
              <div className="text-[10px] text-slate-300/80 mt-0.5">{stat.sub}</div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 relative z-10">
        <div className="absolute top-5 right-5 flex items-center p-1 rounded-xl bg-[var(--card)] backdrop-blur-xl border border-[var(--border)] shadow-lg">
          <button
            onClick={() => setTheme('light')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              mode === 'light'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <Sun size={14} /> Light
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
              mode === 'dark'
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <Moon size={14} /> Dark
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-md cs-card p-7 sm:p-8"
        >
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#007BA7] to-[#FF2D92] flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <div>
              <div className="text-lg font-bold text-[var(--foreground)]">CargoSense</div>
              <div className="text-[10px] font-mono text-[var(--muted-foreground)]">FLEET INTELLIGENCE</div>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-1 tracking-tight">Sign in to Command</h2>
          <p className="text-sm text-[var(--muted-foreground)] mb-6">Access live lorry telemetry, AI risk alerts &amp; 3D twin</p>

          <div className="grid grid-cols-2 gap-3 mb-5">
            <button
              onClick={() => handleSocial('google')}
              disabled={loading}
              className="flex items-center justify-center gap-2 h-10 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--primary)] transition-all disabled:opacity-50 cursor-pointer"
            >
              <span className="font-bold text-base">G</span> Google
            </button>
            <button
              onClick={() => handleSocial('microsoft')}
              disabled={loading}
              className="flex items-center justify-center gap-2 h-10 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--primary)] transition-all disabled:opacity-50 cursor-pointer"
            >
              <span className="text-base">⊞</span> Microsoft
            </button>
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-[var(--border)]" />
            <span className="text-[11px] text-[var(--muted-foreground)]">or continue with email</span>
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[12px] font-medium text-[var(--muted-foreground)] block mb-1.5">Email</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 pl-10 pr-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
                  placeholder="you@company.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[12px] font-medium text-[var(--muted-foreground)] block mb-1.5">Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 pl-10 pr-9 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[13px] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)] transition-colors"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-[#007BA7]"
                />
                <span className="text-[12px] text-[var(--muted-foreground)]">Remember me</span>
              </label>
              <button type="button" className="text-[12px] text-[var(--primary)] hover:underline">
                Forgot password?
              </button>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-[12px]"
                >
                  <AlertCircle size={14} />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#007BA7] to-[#FF2D92] text-white text-[13px] font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-lg shadow-[#FF2D92]/25 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : (
                <>
                  <Zap size={15} /> Launch Fleet Dashboard
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--border)]">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[10px] text-[var(--muted-foreground)] font-mono tracking-wider">ONE-CLICK DEMO ROLES (PW: demo1234)</p>
              <CheckCircle2 size={12} className="text-emerald-600" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const selected = email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => setEmail(acc.email)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all cursor-pointer ${
                      selected ? 'ring-2 ring-[#FF2D92]/60 scale-[1.02]' : 'hover:opacity-90'
                    }`}
                    style={{
                      borderColor: `${acc.color}55`,
                      color: acc.color,
                      background: `${acc.color}16`,
                    }}
                  >
                    {acc.role}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
