import Header from '../components/layout/Header';
import LoadCellBasementShowcase from '../components/LoadCellBasementShowcase';

export default function LoadMonitoring() {
  return (
    <div className="flex flex-col h-full">
      <Header
        title="Load Monitoring"
        subtitle="ESP32 4-load-cell live readings and real-time weight distribution sharing"
      />
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <LoadCellBasementShowcase />
      </div>
    </div>
  );
}
