import { Html } from '@react-three/drei';
import { VEHICLE_PROFILE } from '../../config/truckConfig';
import { useTwinStore } from '../../store/useTwinStore';
import {
  computeWeightDistribution,
  formatMetric,
} from '../../utils/weightUtils';

function AxleLoadBadge({
  position,
  title,
  weightKg,
  pct,
  isOverloaded,
  accentColor,
}) {
  const barRatio = pct != null ? Math.min(1, Math.max(0.08, pct / 100)) : 0.15;
  const ringColor = isOverloaded ? '#ff3b5c' : accentColor;

  return (
    <group position={position}>
      {/* Ground-plane load intensity ring */}
      <mesh position={[0, -position[1] + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.48 + barRatio * 0.28, 28]} />
        <meshBasicMaterial color={ringColor} transparent opacity={0.55} />
      </mesh>

      {/* Vertical Load Column */}
      <mesh position={[0, (barRatio * 0.9) / 2 - position[1] + 0.05, 0]}>
        <cylinderGeometry args={[0.045, 0.045, barRatio * 0.9, 12]} />
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={1.1}
          transparent
          opacity={0.75}
        />
      </mesh>

      <Html position={[0, 0.45, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
        <div
          className={`px-2 py-1 rounded border text-[10px] font-mono whitespace-nowrap bg-black/85 ${
            isOverloaded
              ? 'border-rose-500 text-rose-200 shadow-[0_0_12px_rgba(255,59,92,0.5)]'
              : 'border-cyan-400/50 text-cyan-100'
          }`}
        >
          <div className="text-[9px] uppercase tracking-wider text-slate-400">
            {title}
          </div>
          <div className="font-bold">
            {formatMetric(weightKg, 'kg')}
            {pct != null ? ` (${pct}%)` : ''}
          </div>
        </div>
      </Html>
    </group>
  );
}

/**
 * Module 06: Dynamic 3D weight markers attached near Front Axle, Rear Axle, and Total Vehicle.
 */
export default function WeightIndicators3D() {
  const showWeightMarkers = useTwinStore((s) => s.showWeightMarkers);
  const telemetry = useTwinStore((s) => s.telemetry);
  const limits = useTwinStore((s) => s.limits);

  if (!showWeightMarkers) return null;

  const dims = VEHICLE_PROFILE.dimensions;
  const dist = computeWeightDistribution(telemetry, limits);

  const frontOver =
    limits.configured &&
    limits.maxFrontAxleKg != null &&
    dist.front != null &&
    dist.front > limits.maxFrontAxleKg;

  const rearOver =
    limits.configured &&
    limits.maxRearAxleKg != null &&
    dist.rear != null &&
    dist.rear > limits.maxRearAxleKg;

  return (
    <group name="WeightIndicators3D">
      <AxleLoadBadge
        position={[dims.frontAxleX, 0.35, 1.48]}
        title="FRONT AXLE"
        weightKg={dist.front}
        pct={dist.frontPct}
        isOverloaded={frontOver}
        accentColor="#00e5ff"
      />
      <AxleLoadBadge
        position={[dims.rearAxleX, 0.35, 1.54]}
        title="REAR AXLE"
        weightKg={dist.rear}
        pct={dist.rearPct}
        isOverloaded={rearOver}
        accentColor="#00ff9d"
      />
    </group>
  );
}
