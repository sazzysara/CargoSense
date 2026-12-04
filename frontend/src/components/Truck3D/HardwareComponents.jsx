import { useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { HARDWARE_CATEGORIES } from '../../config/hardwareConfig';
import { useTwinStore } from '../../store/useTwinStore';
import { formatMetric } from '../../utils/weightUtils';

function HardwareMarker({ component, isSelected, onSelect, readingText }) {
  const ringRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const category =
    HARDWARE_CATEGORIES[component.category] ?? HARDWARE_CATEGORIES.controller;
  const activeColor = isSelected ? '#00ff9d' : category.color;

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const base = isSelected ? 1.25 : 1.0;
    const pulse = base + Math.sin(t * 3.2) * (isSelected ? 0.14 : 0.06);
    ringRef.current.scale.set(pulse, pulse, pulse);
  });

  const [dx, dy, dz] = component.dimensions ?? [0.16, 0.16, 0.16];

  return (
    <group
      name={`HardwareMarker_${component.id}`}
      position={component.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(component.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Component Body */}
      <mesh>
        <boxGeometry args={[dx, dy, dz]} />
        <meshStandardMaterial
          color={activeColor}
          emissive={activeColor}
          emissiveIntensity={isSelected ? 1.5 : hovered ? 1.15 : 0.8}
          transparent
          opacity={isSelected ? 0.85 : 0.55}
        />
      </mesh>

      {/* Outer Halo Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.max(dx, dz) * 0.72, Math.max(dx, dz) * 0.92, 24]} />
        <meshBasicMaterial
          color={activeColor}
          transparent
          opacity={isSelected ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Floating Engineering Callout on Hover or Selection */}
      {(isSelected || hovered) && (
        <Html
          position={[0, dy / 2 + 0.24, 0]}
          center
          distanceFactor={8}
          style={{ pointerEvents: 'none' }}
        >
          <div className="px-2.5 py-1.5 rounded border border-emerald-400/60 bg-black/90 text-[11px] text-white whitespace-nowrap shadow-[0_0_12px_rgba(0,255,157,0.35)]">
            <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
              <span>{component.name}</span>
              {component.provisional && (
                <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  PROVISIONAL
                </span>
              )}
            </div>
            <div className="text-[10px] font-mono text-cyan-200 mt-0.5">
              Reading: {readingText}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Module 05: Selectable 3D Hardware Components positioned relative to truck structure.
 */
export default function HardwareComponents() {
  const showComponents = useTwinStore((s) => s.showComponents);
  const hardwareList = useTwinStore((s) => s.hardwareList);
  const componentVisibility = useTwinStore((s) => s.componentVisibility);
  const selectedComponentId = useTwinStore((s) => s.selectedComponentId);
  const telemetry = useTwinStore((s) => s.telemetry);
  const selectComponent = useTwinStore((s) => s.selectComponent);

  if (!showComponents) return null;

  return (
    <group name="HardwareComponentsGroup">
      {hardwareList.map((comp) => {
        if (componentVisibility[comp.id] === false) return null;

        const rawVal = comp.telemetryKey ? telemetry[comp.telemetryKey] : null;
        const readingText =
          typeof rawVal === 'number'
            ? formatMetric(rawVal, comp.unit ?? '', comp.unit === 'V' ? 2 : 0)
            : rawVal
              ? String(rawVal)
              : 'N/A';

        return (
          <HardwareMarker
            key={comp.id}
            component={comp}
            isSelected={selectedComponentId === comp.id}
            onSelect={selectComponent}
            readingText={readingText}
          />
        );
      })}
    </group>
  );
}
