import { Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import Sidebar from './Sidebar';
import { useThemeStore } from '../../stores/appStore';

export default function Layout() {
  const { mode } = useThemeStore();

  return (
    <div className="lorry-app-shell flex h-screen overflow-hidden">
      {/* Realistic lorry full-bleed background + adaptive scrim */}
      <div className="lorry-bg-image" aria-hidden="true" />
      <div className="lorry-bg-scrim" aria-hidden="true" />

      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <Toaster
        position="top-right"
        theme={mode}
        toastOptions={{
          style: {
            background: 'var(--card-solid)',
            border: '1px solid var(--border)',
            color: 'var(--foreground)',
            backdropFilter: 'blur(16px)',
          },
        }}
      />
    </div>
  );
}
