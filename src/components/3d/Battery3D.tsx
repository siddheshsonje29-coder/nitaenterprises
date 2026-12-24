import { type RefObject, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { BatteryCharging } from 'lucide-react'
import { SafeCanvas } from '@/components/3d/SafeCanvas'
import { useMotionPreference } from '@/hooks/useMotionPreference'

function BatteryInverterScene({
  reducedMotion,
  pointerRef,
}: {
  reducedMotion: boolean
  pointerRef: RefObject<{ x: number; y: number }>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const chargePulseRef = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (groupRef.current && !reducedMotion) {
      const targetY = Math.sin(state.clock.elapsedTime * 0.42) * 0.24 + pointerRef.current.x * 0.3
      const targetX = -pointerRef.current.y * 0.14
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, dt * 4)
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, dt * 4)
    }
    if (chargePulseRef.current && !reducedMotion) {
      const t = (state.clock.elapsedTime * 0.85) % 1
      chargePulseRef.current.position.x = THREE.MathUtils.lerp(0.65, -0.65, t)
    }
  })

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 4]} intensity={1.9} color="#FFF0C4" />
      <pointLight position={[0, 1.6, 2.2]} intensity={2} color="#F5B82E" />

      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.08}
        floatIntensity={reducedMotion ? 0 : 0.24}
      >
        <group ref={groupRef} position={[0, -0.1, 0]}>
          <group position={[-0.95, -0.1, 0]}>
            <mesh>
              <boxGeometry args={[1.3, 0.88, 0.95]} />
              <meshStandardMaterial color="#151821" metalness={0.72} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.08, 0.48]}>
              <planeGeometry args={[1.06, 0.42]} />
              <meshStandardMaterial color="#0A0B10" metalness={0.9} roughness={0.12} />
            </mesh>
            {[-0.28, 0, 0.28].map((x, idx) => (
              <mesh key={idx} position={[x, 0.08, 0.49]}>
                <boxGeometry args={[0.16, 0.06, 0.02]} />
                <meshStandardMaterial
                  color="#F5B82E"
                  emissive="#F5B82E"
                  emissiveIntensity={0.85}
                />
              </mesh>
            ))}
          </group>

          <group position={[0.98, 0.08, 0]}>
            <mesh>
              <boxGeometry args={[1.15, 1.32, 0.88]} />
              <meshStandardMaterial color="#12141B" metalness={0.62} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.69, 0]}>
              <boxGeometry args={[1.18, 0.08, 0.91]} />
              <meshStandardMaterial color="#B87932" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[-0.32, 0.78, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.12, 16]} />
              <meshStandardMaterial color="#F5B82E" metalness={0.95} roughness={0.15} />
            </mesh>
            <mesh position={[0.32, 0.78, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.12, 16]} />
              <meshStandardMaterial color="#B87932" metalness={0.95} roughness={0.15} />
            </mesh>
            {[0.25, 0.02, -0.21].map((y, idx) => (
              <mesh key={idx} position={[0, y, 0.45]}>
                <boxGeometry args={[0.58, 0.11, 0.02]} />
                <meshStandardMaterial
                  color="#F5B82E"
                  emissive="#F5B82E"
                  emissiveIntensity={0.65 - idx * 0.12}
                />
              </mesh>
            ))}
          </group>

          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[0.95, 0.05, 0.05]} />
            <meshStandardMaterial color="#B87932" emissive="#F5B82E" emissiveIntensity={0.4} />
          </mesh>

          {!reducedMotion && (
            <mesh ref={chargePulseRef} position={[0, -0.1, 0.04]}>
              <sphereGeometry args={[0.08, 12, 12]} />
              <meshBasicMaterial color="#FFE694" />
            </mesh>
          )}
        </group>
      </Float>

      {!reducedMotion && (
        <Sparkles
          count={14}
          scale={[4.5, 3, 2.5]}
          size={2}
          speed={0.4}
          opacity={0.6}
          color="#F5B82E"
        />
      )}
    </>
  )
}

function BatteryFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A]/80 p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F5B82E]/40 bg-[#F5B82E]/10 text-[#F5B82E]">
        <BatteryCharging className="h-8 w-8" />
      </div>
      <p className="text-sm font-medium text-[#B8BAC2]">
        Battery Servicing &amp; Inverter Backup Solutions
      </p>
    </div>
  )
}

export function Battery3D() {
  const { prefersReducedMotion } = useMotionPreference()
  const pointerRef = useRef({ x: 0, y: 0 })

  return (
    <div
      className="relative h-[320px] w-full sm:h-[380px]"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        pointerRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      }}
      onPointerLeave={() => {
        pointerRef.current.x = 0
        pointerRef.current.y = 0
      }}
    >
      <SafeCanvas camera={{ position: [0, 0.4, 4.9], fov: 42 }} fallback={<BatteryFallback />}>
        <BatteryInverterScene reducedMotion={prefersReducedMotion} pointerRef={pointerRef} />
      </SafeCanvas>
    </div>
  )
}
