import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Truck,
  Scale,
  Camera,
  Bot,
  Volume2,
  Gauge,
  Package,
  Box,
  MapPin,
  Bell,
  BarChart3,
  FileText,
  Settings,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
  Radio,
  Navigation,
} from 'lucide-react';
import { useAuthStore, useUIStore, useSimStore, useThemeStore } from '../../stores/appStore';
import { getVehicleMedia } from '../../data/fleetMedia';
import LorryImbalancePhoto from '../LorryImbalancePhoto';

const NAV_GROUPS = [
  {
    title: 'Fleet Operations',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['all'] },
      { to: '/fleet', icon: Truck, label: 'Live Trucks', roles: ['all'] },
      { to: '/load', icon: Scale, label: 'Load Monitor', roles: ['all'] },
      { to: '/road', icon: Navigation, label: 'Road Intel', roles: ['all'] },
      { to: '/camera', icon: Camera, label: 'Camera AI', roles: ['all'] },
    ],
  },
  {
    title: 'Twin & Intelligence',
    items: [
      { to: '/digital-twin', icon: Box, label: 'Digital Twin', roles: ['all'] },
      { to: '/map', icon: MapPin, label: 'Live Map', roles: ['all'] },
      { to: '/ai-agent', icon: Bot, label: 'AI Agent', roles: ['all'] },
      { to: '/voice', icon: Volume2, label: 'Voice Alerts', roles: ['all'] },
    ],
  },
  {
    title: 'Logistics & Analytics',
    items: [
      { to: '/driver', icon: Gauge, label: 'Driver Hub', roles: ['driver', 'admin', 'fleet_manager', 'transport_supervisor'] },
      { to: '/warehouse', icon: Package, label: 'Warehouse', roles: ['warehouse_operator', 'admin', 'transport_supervisor'] },
      { to: '/alerts', icon: Bell, label: 'Alerts', roles: ['all'] },
      { to: '/analytics', icon: BarChart3, label: 'Analytics', roles: ['all'] },
      { to: '/reports', icon: FileText, label: 'Reports', roles: ['all'] },
      { to: '/ai-chat', icon: MessageCircle, label: 'AI Chat', roles: ['all'] },
      { to: '/settings', icon: Settings, label: 'Settings', roles: ['all'] },
    ],
  },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { mode } = useThemeStore();
  const isLight = mode === 'light';
  const { alerts, vehicles, selectedVehicleId } = useSimStore();
  const navigate = useNavigate();
  const unacked = alerts.filter((a) => !a.acknowledged && a.severity === 'critical').length;
  const activeVehicle = vehicles[selectedVehicleId] || Object.values(vehicles)[0];
  const activeMedia = getVehicleMedia(activeVehicle?.vehicle.id || 'v1');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.roles.includes('all') || (user && item.roles.includes(user.role))
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 72 : 244 }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      className={`relative flex flex-col h-screen border-r border-[var(--border)] z-40 shrink-0 ${
        isLight ? 'bg-white' : 'bg-[var(--card)] backdrop-blur-2xl'
      }`}
      style={{ overflow: 'visible' }}
    >
      <div className="flex items-center gap-3.5 px-5 py-4.5 border-b border-[var(--border)] shrink-0 overflow-hidden">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
            isLight
              ? 'bg-gradient-to-br from-[#2EB8AC] to-[#4F46E5]'
              : 'bg-gradient-to-br from-[#007BA7] to-[#FF2D92] glow-sand shadow-md'
          }`}
        >
          <Shield size={17} className="text-white" />
        </div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="min-w-0 space-y-0.5"
            >
              <div className="text-[15px] font-bold tracking-tight text-[var(--foreground)] leading-tight">
                CargoSense
              </div>
              <div className="text-[10px] tracking-[0.06em] text-[var(--muted-foreground)] leading-tight font-mono">
                FLEET AI v2.4
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!sidebarCollapsed && activeVehicle && (
        <button
          onClick={() => navigate('/fleet')}
          className={`mx-3.5 mt-3.5 rounded-xl overflow-hidden border border-[var(--border)] text-left group hover:border-[var(--border-strong)] transition-all shrink-0 ${
            isLight ? 'bg-[#F8F9FC]' : 'bg-[var(--muted)]'
          }`}
        >
          <div className="relative h-16 w-full overflow-hidden">
            <LorryImbalancePhoto
              src={activeMedia.image}
              alt={activeVehicle.vehicle.model}
              loadCells={activeVehicle.loadCells}
              roll={activeVehicle.imu.roll}
              compact
              hideBadge
              className="w-full h-full"
              imgClassName="group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
            <div className="absolute top-1.5 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeVehicle.vehicle.status === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-[9px] font-mono text-white uppercase">{activeVehicle.vehicle.status}</span>
            </div>
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-white pointer-events-none">
              <span className="text-[11px] font-mono font-bold tracking-tight">{activeVehicle.vehicle.plateNumber}</span>
              <span className="text-[10px] font-mono text-[#7ecce8]">{activeVehicle.vehicle.speed} km/h</span>
            </div>
          </div>
          <div className="px-3 py-2 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-green shrink-0" />
            <span className="text-[10px] text-[var(--muted-foreground)] font-mono truncate tracking-wide">
              SIM LIVE · {Object.keys(vehicles).length} LORRIES
            </span>
            <Radio size={10} className="text-[var(--primary)] ml-auto animate-pulse shrink-0" />
          </div>
        </button>
      )}

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            {!sidebarCollapsed && (
              <div className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[var(--muted-foreground)] opacity-75">
                {group.title}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'}>
                  {({ isActive }) => (
                    <div
                      className={`sidebar-item ${isActive ? 'active' : ''}`}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      <item.icon size={17} className="shrink-0" />
                      <AnimatePresence>
                        {!sidebarCollapsed && (
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-[13px] truncate tracking-[0.01em]"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                      {item.to === '/alerts' && unacked > 0 && (
                        <span
                          className={`ml-auto min-w-[18px] h-[18px] rounded-full text-white text-[10px] font-bold flex items-center justify-center ${
                            isLight ? 'bg-[#4F46E5]' : 'bg-[#FF2D92] animate-pulse-red'
                          }`}
                        >
                          {unacked}
                        </span>
                      )}
                    </div>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-3.5 shrink-0">
        {!sidebarCollapsed && user && (
          <div className="flex items-center gap-3 mb-2.5 px-2.5 py-1">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold text-white shrink-0 ${
                isLight
                  ? 'bg-gradient-to-br from-[#2EB8AC] to-[#4F46E5]'
                  : 'bg-gradient-to-br from-[#007BA7] to-[#FF2D92]'
              }`}
            >
              {user.avatar}
            </div>
            <div className="overflow-hidden space-y-0.5">
              <div className="text-[12.5px] font-semibold text-[var(--foreground)] truncate">{user.name}</div>
              <div className="text-[10.5px] text-[var(--muted-foreground)] capitalize truncate">
                {user.role.replace('_', ' ')}
              </div>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`sidebar-item w-full ${
            isLight
              ? 'text-[#6B7280] hover:text-[#EF4444] hover:bg-red-50'
              : 'text-[#FF2D92] hover:text-[#ff6cb4] hover:bg-[#FF2D92]/10'
          }`}
          title={sidebarCollapsed ? 'Logout' : undefined}
        >
          <LogOut size={15} className="shrink-0" />
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Logout
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <button
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
        className="absolute top-1/2 -right-3 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--card-solid)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--primary)] transition-colors z-50 shadow-md"
      >
        {sidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </motion.aside>
  );
}
