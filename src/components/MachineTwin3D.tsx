import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Group } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { ComponentHealth, ComponentKey, Machine } from '../types/twin'

interface MachineTwin3DProps {
  machine: Machine
  rpm: number
  components?: Record<ComponentKey, ComponentHealth>
  selectedComponent: ComponentKey | null
  onSelectComponent: (componentKey: ComponentKey) => void
  exploded?: boolean
  heatmapMode?: boolean
  resetCameraSignal?: number
}

const colors = {
  healthy: '#34d399',
  warning: '#fbbf24',
  critical: '#f43f5e',
}

function Part({
  part,
  position,
  selected,
  onSelect,
  children,
  exploded = false,
  explodedOffset = [0, 0, 0],
  heatmapMode = false,
}: {
  part: ComponentHealth
  position: [number, number, number]
  selected: boolean
  onSelect: () => void
  children: ReactNode
  exploded?: boolean
  explodedOffset?: [number, number, number]
  heatmapMode?: boolean
}) {
  const [hovered, setHovered] = useState(false)
  const groupRef = useRef<Group>(null)
  const color = colors[part.status]
  useFrame((_, delta) => {
    if (!groupRef.current) return
    const factor = Math.min(1, delta * 4)
    groupRef.current.position.x += ((position[0] + (exploded ? explodedOffset[0] : 0)) - groupRef.current.position.x) * factor
    groupRef.current.position.y += ((position[1] + (exploded ? explodedOffset[1] : 0)) - groupRef.current.position.y) * factor
    groupRef.current.position.z += ((position[2] + (exploded ? explodedOffset[2] : 0)) - groupRef.current.position.z) * factor
  })
  useEffect(() => {
    groupRef.current?.traverse((object) => {
      const mesh = object as { material?: { emissiveIntensity?: number } | { emissiveIntensity?: number }[] }
      const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
      materials.forEach((material) => {
        if (typeof material.emissiveIntensity === 'number') {
          material.emissiveIntensity = heatmapMode ? (part.status === 'healthy' ? 0.18 : 1.15) : selected ? 0.55 : 0.14
        }
      })
    })
  }, [heatmapMode, part.status, selected])
  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(event) => { event.stopPropagation(); onSelect() }}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto' }}
    >
      {children}
      {hovered && !selected && <pointLight position={[0, 0.8, 0]} color={color} intensity={0.45} distance={2.2} />}
    </group>
  )
}

function Rotor({ rpm, status, selected }: { rpm: number; status: ComponentHealth['status']; selected: boolean }) {
  const rotorRef = useRef<Group>(null)
  useFrame((_, delta) => {
    if (rotorRef.current) rotorRef.current.rotation.x += delta * Math.min(rpm / 800, 14)
  })
  const color = colors[status]
  return (
    <group ref={rotorRef} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.32, 0.32, 1.7, 32]} />
        <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.24} />
      </mesh>
      {[0.3, 0.62, 0.94, 1.26, 1.56].map((x) => (
        <mesh key={x} position={[x - 0.9, 0, 0]}>
          <torusGeometry args={[0.34, 0.045, 10, 32]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.75 : 0.18} metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.87, 0, 0]}>
        <cylinderGeometry args={[0.48, 0.48, 0.16, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 0.8 : 0.22} metalness={0.75} roughness={0.3} />
      </mesh>
    </group>
  )
}

function Scene({
  machine,
  rpm,
  components: componentOverride,
  selectedComponent,
  onSelectComponent,
  exploded = false,
  heatmapMode = false,
  resetCameraSignal = 0,
}: MachineTwin3DProps) {
  const components = componentOverride ?? machine.components
  const bearingPulse = useRef<Group>(null)
  const controlsRef = useRef<OrbitControlsImpl>(null)
  useEffect(() => {
    if (resetCameraSignal > 0) controlsRef.current?.reset()
  }, [resetCameraSignal])
  useFrame((state) => {
    if (bearingPulse.current) {
      const selected = selectedComponent === 'bearing'
      const critical = components.bearing.status === 'critical'
      const pulse = critical ? 0.72 + Math.sin(state.clock.elapsedTime * 3.2) * 0.2 : selected ? 0.7 : 0.18
      bearingPulse.current.children.forEach((child) => {
        const mesh = child as { material?: { emissiveIntensity?: number } }
        if (mesh.material && 'emissiveIntensity' in mesh.material) mesh.material.emissiveIntensity = pulse
      })
    }
  })

  const component = (key: ComponentKey) => components[key]
  const isSelected = (key: ComponentKey) => selectedComponent === key

  return (
    <>
      <color attach="background" args={['#020617']} />
      <fog attach="fog" args={['#020617', 12, 24]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={2} color="#dbeafe" />
      <pointLight position={[-5, 3, -3]} intensity={1.1} color="#22d3ee" />
      <gridHelper args={[20, 32, '#164e63', '#1e293b']} position={[0, -0.02, 0]} />

      <group position={[0, -0.45, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 0.55, 3.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.1, 0.12, 2.8]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.3} />
        </mesh>
        {[-2.15, 2.15].map((x) => [-1.12, 1.12].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.28, z]}>
            <boxGeometry args={[0.16, 0.85, 0.16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
          </mesh>
        )))}
        <mesh position={[0, 0.43, -1.32]}>
          <boxGeometry args={[4.5, 0.06, 0.08]} />
          <meshStandardMaterial color="#0e7490" metalness={0.7} roughness={0.35} />
        </mesh>

        <Part part={component('spindle')} position={[-0.65, 1.25, 0.05]} exploded={exploded} explodedOffset={[0, 0.75, 0]} heatmapMode={heatmapMode} selected={isSelected('spindle')} onSelect={() => onSelectComponent('spindle')}>
          <mesh position={[-0.48, 0, 0]} castShadow>
            <cylinderGeometry args={[0.56, 0.56, 0.78, 32]} />
            <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.26} />
          </mesh>
          <Rotor rpm={rpm} status={component('spindle').status} selected={isSelected('spindle')} />
        </Part>

        <Part part={component('motor')} position={[-1.95, 1.22, 0.02]} exploded={exploded} explodedOffset={[-0.8, 0, 0]} heatmapMode={heatmapMode} selected={isSelected('motor')} onSelect={() => onSelectComponent('motor')}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.65, 0.65, 1.18, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.86} roughness={0.29} />
          </mesh>
          {Array.from({ length: 8 }, (_, index) => (
            <mesh key={index} rotation={[0, 0, Math.PI / 2]} position={[-0.5 + index * 0.14, 0, 0]}>
              <torusGeometry args={[0.66, 0.035, 8, 32]} />
              <meshStandardMaterial color={colors[component('motor').status]} emissive={colors[component('motor').status]} emissiveIntensity={isSelected('motor') ? 0.5 : 0.1} />
            </mesh>
          ))}
          <mesh position={[0, 0.67, 0]}>
            <boxGeometry args={[0.65, 0.16, 0.62]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
          </mesh>
        </Part>

        <Part part={component('bearing')} position={[0.75, 1.12, 0.05]} exploded={exploded} explodedOffset={[0, 0, 0.75]} heatmapMode={heatmapMode} selected={isSelected('bearing')} onSelect={() => onSelectComponent('bearing')}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <boxGeometry args={[1.1, 1.1, 1.16]} />
            <meshStandardMaterial color="#334155" metalness={0.83} roughness={0.31} />
          </mesh>
          <group ref={bearingPulse} position={[0, 0.08, 0.6]}>
            {[-0.3, 0, 0.3].map((offset) => (
              <mesh key={offset} position={[offset, 0, 0]}>
                <torusGeometry args={[0.32, 0.055, 10, 32]} />
                <meshStandardMaterial color={colors[component('bearing').status]} emissive={colors[component('bearing').status]} emissiveIntensity={0.2} metalness={0.75} roughness={0.28} />
              </mesh>
            ))}
          </group>
          <mesh position={[0, 0.39, 0]}>
            <boxGeometry args={[0.46, 0.12, 0.5]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.28} />
          </mesh>
        </Part>

        <Part part={component('cooling')} position={[1.96, 1.02, 0.05]} exploded={exploded} explodedOffset={[0.85, 0, 0]} heatmapMode={heatmapMode} selected={isSelected('cooling')} onSelect={() => onSelectComponent('cooling')}>
          <mesh castShadow>
            <boxGeometry args={[1.12, 1.35, 1.12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.34} />
          </mesh>
          {Array.from({ length: 6 }, (_, index) => (
            <mesh key={index} position={[0, 0.48 - index * 0.19, 0.57]}>
              <boxGeometry args={[0.78, 0.045, 0.045]} />
              <meshStandardMaterial color={colors[component('cooling').status]} emissive={colors[component('cooling').status]} emissiveIntensity={isSelected('cooling') ? 0.55 : 0.12} metalness={0.65} />
            </mesh>
          ))}
          <mesh position={[0, -0.42, 0.58]}>
            <circleGeometry args={[0.2, 24]} />
            <meshStandardMaterial color="#020617" />
          </mesh>
        </Part>
        <mesh position={[0, 0.8, -0.72]}>
          <boxGeometry args={[3.5, 0.1, 0.12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
      <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} minDistance={5} maxDistance={12} maxPolarAngle={Math.PI / 2.05} />
    </>
  )
}

export default function MachineTwin3D(props: MachineTwin3DProps) {
  const componentMap = props.components ?? props.machine.components
  const selectedPart = props.selectedComponent ? componentMap[props.selectedComponent] : null
  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl">
      <Canvas camera={{ position: [6.8, 5.2, 7.2], fov: 42 }} dpr={[1, 1.5]} shadows>
        <Scene {...props} />
      </Canvas>
      {selectedPart && <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-600/80 bg-slate-950/90 px-3 py-2 text-center shadow-xl backdrop-blur"><p className="text-xs font-semibold text-slate-100">{selectedPart.label}</p><p className="mt-0.5 text-[10px]" style={{ color: colors[selectedPart.status] }}>{selectedPart.score}% health · {selectedPart.status} · {selectedPart.tempC.toFixed(0)}°C · {selectedPart.vibrationMmS.toFixed(1)} mm/s</p></div>}
      <span className="pointer-events-none absolute bottom-3 left-3 rounded border border-slate-700/80 bg-slate-950/75 px-2 py-1 text-[9px] uppercase tracking-[0.2em] text-slate-500">{props.machine.id} · procedural twin</span>
    </div>
  )
}
