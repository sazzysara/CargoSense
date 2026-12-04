import { useEffect, useState } from 'react';
import Header from '../components/layout/Header';
import TopNav from '../components/Truck3D/Dashboard/TopNav';
import ViewportControls from '../components/Truck3D/Dashboard/ViewportControls';
import SensorData from '../components/Truck3D/Dashboard/SensorData';
import WeightDistribution from '../components/Truck3D/Dashboard/weightDistribution';
import HardwareInfoPanel from '../components/Truck3D/Dashboard/HardwareInfoPanel';
import DeviceConfigModal from '../components/Truck3D/Dashboard/DeviceConfigModal';
import TruckScene from '../components/Truck3D/TruckScene';
import { useTwinStore } from '../store/useTwinStore';
import { telemetryClient } from '../services/telemetryService';

export default function DigitalTwin() {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const deviceConfig = useTwinStore((s) => s.deviceConfig);

  useEffect(() => {
    telemetryClient.start(deviceConfig);
    return () => {
      telemetryClient.stop();
    };
  }, [deviceConfig]);

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Digital Twin"
        subtitle="Ashok Leyland 3D Holographic Twin · Live WebSocket telemetry, axle load & hardware diagnostics"
      />

      <div className="digital-twin-scope flex-1 min-h-0 overflow-y-auto bg-black text-[var(--text-primary)] flex flex-col">
        <TopNav onOpenConfigModal={() => setIsConfigOpen(true)} />

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 max-w-[1920px] w-full mx-auto">
          {/* Primary 3D Holographic Viewport */}
          <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-2.5 min-h-[480px] lg:min-h-[calc(100vh-11rem)]">
            <ViewportControls />
            <div className="flex-1 min-h-[420px]">
              <TruckScene />
            </div>
          </div>

          {/* Right Engineering Telemetry & Component Panels */}
          <aside className="lg:col-span-4 xl:col-span-4 flex flex-col gap-3 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto pr-0.5">
            <SensorData />
            <WeightDistribution />
            <HardwareInfoPanel />
          </aside>
        </div>

        <DeviceConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
      </div>
    </div>
  );
}
