import { type RefObject, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { MonitorPlay } from 'lucide-react'
import { SafeCanvas } from '@/components/3d/SafeCanvas'
import { useMotionPreference } from '@/hooks/useMotionPreference'

function ProjectorScene({
  reducedMotion,
  pointerRef,
}: {
  reducedMotion: boolean
  pointerRef: RefObject<{ x: number; y: number }>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const beamRef = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (groupRef.current && !reducedMotion) {
      const targetY = Math.sin(state.clock.elapsedTime * 0.35) * 0.16 - 0.25 + pointerRef.current.x * 0.25
      const targetX = -pointerRef.current.y * 0.12
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, dt * 4)
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, dt * 4)
    }
    if (beamRef.current && !reducedMotion) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.16 + Math.sin(state.clock.elapsedTime * 2.1) * 0.04
    }
  })

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 4, 4]} intensity={1.7} color="#FFF2CA" />
      <pointLight position={[-1.4, 0.2, 0.8]} intensity={2.2} color="#F5B82E" />

      <Float
        speed={reducedMotion ? 0 : 1.2}
        rotationIntensity={reducedMotion ? 0 : 0.06}
        floatIntensity={reducedMotion ? 0 : 0.2}
      >
        <group ref={groupRef} position={[0, -0.1, 0]}>
          <group position={[-1.55, -0.35, 0.7]}>
            <mesh>
              <boxGeometry args={[1.05, 0.36, 0.82]} />
              <meshStandardMaterial color="#181B24" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.98, 0.025, 0.75]} />
              <meshStandardMaterial color="#F5B82E" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0.52, 0, -0.1]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.14, 0.17, 0.22, 24]} />
              <meshStandardMaterial color="#0D0F14" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0.63, 0, -0.1]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.12, 24]} />
              <meshBasicMaterial color="#FFE28A" />
            </mesh>
          </group>

          <mesh
            ref={beamRef}
            position={[0.25, 0.1, -0.1]}
            rotation={[0, 0.42, -Math.PI / 2 + 0.22]}
          >
            <coneGeometry args={[1.15, 2.95, 24, 1, true]} />
            <meshBasicMaterial
              color="#F5B82E"
              transparent
              opacity={0.18}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          <group position={[1.25, 0.42, -0.85]} rotation={[0, -0.42, 0]}>
            <mesh>
              <boxGeometry args={[2.55, 1.56, 0.07]} />
              <meshStandardMaterial color="#141720" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <planeGeometry args={[2.38, 1.38]} />
              <meshStandardMaterial
                color="#FFF8E3"
                emissive="#F5B82E"
                emissiveIntensity={0.22}
                roughness={0.65}
              />
            </mesh>
            <mesh position={[0, -1.08, -0.02]}>
              <cylinderGeometry args={[0.04, 0.04, 0.72, 12]} />
              <meshStandardMaterial color="#B87932" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  )
}

function ProjectorFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A]/80 p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F5B82E]/40 bg-[#F5B82E]/10 text-[#F5B82E]">
        <MonitorPlay className="h-8 w-8" />
      </div>
      <p className="text-sm font-medium text-[#B8BAC2]">
        HD Projector &amp; Large Screen Setup
      </p>
    </div>
  )
}

export function Projector3D() {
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
      <SafeCanvas camera={{ position: [0, 0.4, 5.2], fov: 42 }} fallback={<ProjectorFallback />}>
        <ProjectorScene reducedMotion={prefersReducedMotion} pointerRef={pointerRef} />
      </SafeCanvas>
    </div>
  )
}
