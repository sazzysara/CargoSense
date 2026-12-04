import { Component, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { CAMERA_PRESETS, RENDER_MODES } from '../../config/truckConfig';
import { useTwinStore } from '../../store/useTwinStore';
import TruckChassis from './TruckChassis';
import TruckWheels from './TruckWheels';
import TruckCabin from './TruckCabin';
import TruckCargoBody from './TruckCargoBody';
import TruckDetails from './TruckDetails';
import HardwareComponents from './HardwareComponents';
import WeightIndicators3D from './WeightIndicators3D';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs text-rose-300 bg-black">
          <div>
            <p className="font-semibold uppercase tracking-wider mb-1">
              3D WebGL Viewport Error
            </p>
            <p className="text-slate-400 font-mono">
              {this.state.error.message}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CameraRig({ controlsRef }) {
  const { camera } = useThree();
  const cameraPreset = useTwinStore((s) => s.cameraPreset);
  const cameraRequestVersion = useTwinStore((s) => s.cameraRequestVersion);
  const zoomCommand = useTwinStore((s) => s.zoomCommand);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset] ?? CAMERA_PRESETS.iso;
    camera.position.set(...preset.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...preset.target);
    }
  }, [cameraPreset, cameraRequestVersion, camera, controlsRef]);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    const controls = controlsRef.current;
    const offset = camera.position.clone().sub(controls.target);
    const factor = zoomCommand.direction === 'in' ? 0.8 : 1.25;
    const nextLength = THREE.MathUtils.clamp(
      offset.length() * factor,
      3.0,
      22.0
    );
    offset.setLength(nextLength);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }, [zoomCommand, camera, controlsRef]);

  return null;
}

export default function TruckScene({ children }) {
  const controlsRef = useRef(null);
  const autoRotate = useTwinStore((s) => s.autoRotate);
  const renderMode = useTwinStore((s) => s.renderMode);

  return (
    <div className="relative w-full h-full min-h-[420px] bg-black rounded-lg overflow-hidden border border-[var(--border-subtle)]">
      <CanvasErrorBoundary>
        <Canvas
        dpr={[1, 2]}
        camera={{
          position: CAMERA_PRESETS.iso.position,
          fov: 42,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#000000']} />
        <fog attach="fog" args={['#000000', 18, 45]} />

        <ambientLight intensity={0.45} color="#7dd3fc" />
        <directionalLight position={[8, 12, 6]} intensity={0.95} color="#00e5ff" />
        <directionalLight position={[-8, 6, -6]} intensity={0.5} color="#1e90ff" />
        <pointLight position={[2.5, 2.0, 0]} intensity={0.8} distance={7} color="#00ff9d" />

        <Grid
          position={[0, 0, 0]}
          args={[24, 24]}
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#0a2942"
          sectionSize={2.0}
          sectionThickness={1.0}
          sectionColor="#005577"
          fadeDistance={22}
          fadeStrength={1.5}
          infiniteGrid
        />

        {/* Complete Modular Ashok Leyland 3D Truck */}
        <group name="AshokLeylandTruckRoot">
          <TruckChassis />
          <TruckWheels />
          <TruckCabin />
          <TruckCargoBody />
          <TruckDetails />
          <HardwareComponents />
          <WeightIndicators3D />
          {children}
        </group>

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.07}
          autoRotate={autoRotate}
          autoRotateSpeed={1.2}
          minDistance={3.0}
          maxDistance={22.0}
          maxPolarAngle={Math.PI / 2 - 0.02}
        />
        <CameraRig controlsRef={controlsRef} />

        {/* Subtle Holographic Bloom — avoids washing out mechanical edges */}
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={renderMode === RENDER_MODES.TRANSPARENT ? 0.35 : 0.65}
            luminanceThreshold={0.28}
            luminanceSmoothing={0.65}
            mipmapBlur
          />
        </EffectComposer>
      </Canvas>
      </CanvasErrorBoundary>

      {/* Subtle HUD Corner Overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 text-[10px] hud-mono text-cyan-400/80 bg-black/75 px-2.5 py-1 rounded border border-cyan-500/25">
        <span>DRAG: ORBIT</span>
        <span>·</span>
        <span>SCROLL: ZOOM</span>
        <span>·</span>
        <span>CLICK MARKER: INSPECT</span>
        <span>·</span>
        <span>MODE: {renderMode.toUpperCase()}</span>
      </div>
    </div>
  );
}
