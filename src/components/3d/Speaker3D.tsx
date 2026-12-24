import { type RefObject, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { Volume2 } from 'lucide-react'
import { SafeCanvas } from '@/components/3d/SafeCanvas'
import { useMotionPreference } from '@/hooks/useMotionPreference'

function SpeakerUnit({
  position,
  rotationY = 0,
  reducedMotion,
}: {
  position: [number, number, number]
  rotationY?: number
  reducedMotion: boolean
}) {
  const wooferRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (wooferRef.current && !reducedMotion) {
      const beat = 1 + Math.sin(state.clock.elapsedTime * 5.2) * 0.045
      wooferRef.current.scale.set(beat, beat, 1)
    }
  })

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[1.18, 2.05, 0.92]} />
        <meshStandardMaterial color="#141720" metalness={0.55} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0, 0.465]}>
        <boxGeometry args={[1.08, 1.94, 0.02]} />
        <meshStandardMaterial color="#0A0B10" metalness={0.4} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.56, 0.49]}>
        <boxGeometry args={[0.68, 0.34, 0.05]} />
        <meshStandardMaterial
          color="#F5B82E"
          metalness={0.85}
          roughness={0.22}
          emissive="#B87932"
          emissiveIntensity={0.2}
        />
      </mesh>
      <mesh position={[0, -0.28, 0.485]}>
        <torusGeometry args={[0.42, 0.035, 12, 36]} />
        <meshStandardMaterial color="#F5B82E" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh ref={wooferRef} position={[0, -0.28, 0.48]}>
        <circleGeometry args={[0.39, 36]} />
        <meshStandardMaterial color="#1D212D" metalness={0.65} roughness={0.32} />
      </mesh>
      <mesh position={[0, -0.28, 0.51]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#B87932" metalness={0.88} roughness={0.22} />
      </mesh>
    </group>
  )
}

function SoundStageScene({
  reducedMotion,
  pointerRef,
}: {
  reducedMotion: boolean
  pointerRef: RefObject<{ x: number; y: number }>
}) {
  const stageRef = useRef<THREE.Group>(null)
  const waveOneRef = useRef<THREE.Mesh>(null)
  const waveTwoRef = useRef<THREE.Mesh>(null)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (stageRef.current && !reducedMotion) {
      const targetY = Math.sin(state.clock.elapsedTime * 0.45) * 0.25 + pointerRef.current.x * 0.35
      const targetX = -pointerRef.current.y * 0.14
      stageRef.current.rotation.y = THREE.MathUtils.lerp(stageRef.current.rotation.y, targetY, dt * 4)
      stageRef.current.rotation.x = THREE.MathUtils.lerp(stageRef.current.rotation.x, targetX, dt * 4)
    }
    if (waveOneRef.current && !reducedMotion) {
      const s = 1 + ((state.clock.elapsedTime * 0.7) % 1) * 0.85
      waveOneRef.current.scale.set(s, s, 1)
      const mat = waveOneRef.current.material as THREE.MeshStandardMaterial
      mat.opacity = 1 - ((state.clock.elapsedTime * 0.7) % 1)
    }
    if (waveTwoRef.current && !reducedMotion) {
      const phase = (state.clock.elapsedTime * 0.7 + 0.5) % 1
      const s = 1 + phase * 0.85
      waveTwoRef.current.scale.set(s, s, 1)
      const mat = waveTwoRef.current.material as THREE.MeshStandardMaterial
      mat.opacity = 1 - phase
    }
  })

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.9} color="#FFF0C4" />
      <pointLight position={[0, 2.5, 2]} intensity={2.1} color="#F5B82E" />
      <pointLight position={[-3, -1, 3]} intensity={1.1} color="#B87932" />

      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.08}
        floatIntensity={reducedMotion ? 0 : 0.25}
      >
        <group ref={stageRef} position={[0, -0.15, 0]}>
          <SpeakerUnit position={[-1.25, 0.15, 0]} rotationY={0.24} reducedMotion={reducedMotion} />
          <SpeakerUnit position={[1.25, 0.15, 0]} rotationY={-0.24} reducedMotion={reducedMotion} />

          <mesh position={[0, -0.68, 0.45]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[1.35, 0.22, 0.9]} />
            <meshStandardMaterial color="#181B24" metalness={0.75} roughness={0.3} />
          </mesh>
          {[-0.42, -0.21, 0, 0.21, 0.42].map((x, idx) => (
            <mesh key={idx} position={[x, -0.53, 0.46]} rotation={[-0.25, 0, 0]}>
              <boxGeometry args={[0.07, 0.04, 0.48]} />
              <meshStandardMaterial
                color="#F5B82E"
                emissive="#F5B82E"
                emissiveIntensity={0.45}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
          ))}

          <mesh ref={waveOneRef} position={[0, 0.2, -0.3]}>
            <torusGeometry args={[1.65, 0.018, 10, 48]} />
            <meshStandardMaterial
              color="#F5B82E"
              emissive="#F5B82E"
              emissiveIntensity={0.9}
              transparent
              opacity={0.6}
            />
          </mesh>
          <mesh ref={waveTwoRef} position={[0, 0.2, -0.3]}>
            <torusGeometry args={[1.65, 0.015, 10, 48]} />
            <meshStandardMaterial
              color="#B87932"
              emissive="#B87932"
              emissiveIntensity={0.7}
              transparent
              opacity={0.5}
            />
          </mesh>
        </group>
      </Float>
    </>
  )
}

function SpeakerFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A]/80 p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F5B82E]/40 bg-[#F5B82E]/10 text-[#F5B82E]">
        <Volume2 className="h-8 w-8" />
      </div>
      <p className="text-sm font-medium text-[#B8BAC2]">
        Professional Sound &amp; Lighting Setup
      </p>
    </div>
  )
}

export function Speaker3D() {
  const { prefersReducedMotion } = useMotionPreference()
  const pointerRef = useRef({ x: 0, y: 0 })

  return (
    <div
      className="relative h-[340px] w-full sm:h-[400px]"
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
      <SafeCanvas camera={{ position: [0, 0.5, 5.4], fov: 42 }} fallback={<SpeakerFallback />}>
        <SoundStageScene reducedMotion={prefersReducedMotion} pointerRef={pointerRef} />
      </SafeCanvas>
    </div>
  )
}
