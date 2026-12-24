import { type RefObject, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { Layers } from 'lucide-react'
import { SafeCanvas } from '@/components/3d/SafeCanvas'
import { useMotionPreference } from '@/hooks/useMotionPreference'
import type { EventSetupConfig } from '@/types/admin'

function StageSpeaker({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number]
  scale?: number
  rotationY?: number
}) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[0.52, 0.96, 0.44]} />
        <meshStandardMaterial color="#141720" metalness={0.6} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.24, 0.23]}>
        <boxGeometry args={[0.32, 0.16, 0.03]} />
        <meshStandardMaterial color="#F5B82E" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.15, 0.23]}>
        <torusGeometry args={[0.16, 0.02, 10, 28]} />
        <meshStandardMaterial color="#F5B82E" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.15, 0.225]}>
        <circleGeometry args={[0.14, 24]} />
        <meshStandardMaterial color="#1E222E" metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  )
}

function EventArrangementScene({
  config,
  reducedMotion,
  pointerRef,
}: {
  config: EventSetupConfig
  reducedMotion: boolean
  pointerRef: RefObject<{ x: number; y: number }>
}) {
  const stageRef = useRef<THREE.Group>(null)

  const hasSound = config.soundRequirement !== 'Not Required'
  const hasLargeSound =
    hasSound &&
    (config.audienceRange === '150–300' ||
      config.audienceRange === '300+' ||
      config.soundRequirement === 'Full Event Sound Setup')
  const hasProjector = config.projectorRequirement !== 'Not Required'
  const isLargeScreen = config.projectorRequirement === 'Projector + Large Screen'
  const hasLighting = config.lightingRequirement !== 'Not Required'
  const hasFullLighting = config.lightingRequirement === 'Ambient + Stage Lighting'

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (stageRef.current && !reducedMotion) {
      const targetY =
        Math.sin(state.clock.elapsedTime * 0.35) * 0.18 + pointerRef.current.x * 0.28
      const targetX = -pointerRef.current.y * 0.12
      stageRef.current.rotation.y = THREE.MathUtils.lerp(
        stageRef.current.rotation.y,
        targetY,
        dt * 4,
      )
      stageRef.current.rotation.x = THREE.MathUtils.lerp(
        stageRef.current.rotation.x,
        targetX,
        dt * 4,
      )
    }
  })

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={1.85} color="#FFF1C9" />
      <pointLight
        position={[0, 2.2, 1.5]}
        intensity={hasLighting ? 2.4 : 1.2}
        color="#F5B82E"
      />

      <Float
        speed={reducedMotion ? 0 : 1.1}
        rotationIntensity={reducedMotion ? 0 : 0.04}
        floatIntensity={reducedMotion ? 0 : 0.14}
      >
        <group ref={stageRef} position={[0, -0.35, 0]}>
          {/* Stage Platform */}
          <mesh position={[0, -0.45, 0]}>
            <boxGeometry args={[4.4, 0.18, 2.5]} />
            <meshStandardMaterial color="#12141A" metalness={0.55} roughness={0.45} />
          </mesh>
          {/* Gold Stage Edge Trim */}
          <mesh position={[0, -0.37, 1.255]}>
            <boxGeometry args={[4.42, 0.04, 0.02]} />
            <meshStandardMaterial
              color="#F5B82E"
              emissive="#B87932"
              emissiveIntensity={0.4}
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>

          {/* Venue Cue: Indoor Wall Backdrop vs Outdoor Perimeter Ring */}
          {config.venueType === 'Indoor' ? (
            <mesh position={[0, 0.72, -1.18]}>
              <boxGeometry args={[4.3, 2.2, 0.06]} />
              <meshStandardMaterial color="#0C0E13" metalness={0.35} roughness={0.65} />
            </mesh>
          ) : (
            <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[2.65, 0.02, 10, 64]} />
              <meshStandardMaterial
                color="#B87932"
                emissive="#B87932"
                emissiveIntensity={0.45}
                transparent
                opacity={0.65}
              />
            </mesh>
          )}

          {/* Sound System Arrangement */}
          {hasSound && (
            <group>
              <StageSpeaker position={[-1.45, 0.14, 0.45]} rotationY={0.22} />
              <StageSpeaker position={[1.45, 0.14, 0.45]} rotationY={-0.22} />

              {hasLargeSound && (
                <>
                  <StageSpeaker position={[-1.92, 0.04, 0.78]} scale={0.82} rotationY={0.35} />
                  <StageSpeaker position={[1.92, 0.04, 0.78]} scale={0.82} rotationY={-0.35} />
                </>
              )}

              {/* Sound Mixer Desk */}
              <mesh position={[0, -0.18, 0.78]} rotation={[-0.22, 0, 0]}>
                <boxGeometry args={[0.92, 0.14, 0.56]} />
                <meshStandardMaterial color="#181B24" metalness={0.75} roughness={0.28} />
              </mesh>
              <mesh position={[0, -0.09, 0.78]} rotation={[-0.22, 0, 0]}>
                <boxGeometry args={[0.72, 0.02, 0.34]} />
                <meshStandardMaterial
                  color="#F5B82E"
                  emissive="#F5B82E"
                  emissiveIntensity={0.45}
                />
              </mesh>
            </group>
          )}

          {/* Projector & Screen Arrangement */}
          {hasProjector && (
            <group>
              {/* Projection Screen */}
              <group position={[0, 0.65, -0.88]}>
                <mesh>
                  <boxGeometry
                    args={[isLargeScreen ? 2.15 : 1.58, isLargeScreen ? 1.25 : 0.96, 0.06]}
                  />
                  <meshStandardMaterial color="#151821" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.035]}>
                  <planeGeometry
                    args={[isLargeScreen ? 1.98 : 1.44, isLargeScreen ? 1.1 : 0.84]}
                  />
                  <meshStandardMaterial
                    color="#FFF8E3"
                    emissive="#F5B82E"
                    emissiveIntensity={0.24}
                    roughness={0.6}
                  />
                </mesh>
              </group>

              {/* Projector Unit */}
              <group position={[0, -0.1, 0.12]}>
                <mesh>
                  <boxGeometry args={[0.48, 0.18, 0.38]} />
                  <meshStandardMaterial color="#1A1D26" metalness={0.75} roughness={0.28} />
                </mesh>
                <mesh position={[0, 0, -0.21]} rotation={[Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.06, 20]} />
                  <meshBasicMaterial color="#FFE28A" />
                </mesh>
              </group>

              {/* Projection Light Cone */}
              <mesh position={[0, 0.28, -0.45]} rotation={[-Math.PI / 2 - 0.56, 0, 0]}>
                <coneGeometry args={[isLargeScreen ? 0.72 : 0.54, 1.15, 24, 1, true]} />
                <meshBasicMaterial
                  color="#F5B82E"
                  transparent
                  opacity={0.16}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}

          {/* Overhead Stage Lighting Truss & Beams */}
          {hasLighting && (
            <group position={[0, 1.65, -0.15]}>
              {/* Horizontal Truss Bar */}
              <mesh>
                <boxGeometry args={[3.5, 0.09, 0.12]} />
                <meshStandardMaterial color="#B87932" metalness={0.85} roughness={0.25} />
              </mesh>

              {(hasFullLighting ? [-1.35, -0.45, 0.45, 1.35] : [-0.95, 0.95]).map(
                (x, idx) => (
                  <group key={idx} position={[x, -0.12, 0]}>
                    {/* Par Light Fixture */}
                    <mesh>
                      <cylinderGeometry args={[0.08, 0.1, 0.18, 16]} />
                      <meshStandardMaterial color="#1A1D26" metalness={0.8} roughness={0.25} />
                    </mesh>
                    {/* Light Beam */}
                    <mesh position={[0, -0.82, 0.12]} rotation={[0.14, 0, 0]}>
                      <coneGeometry args={[0.44, 1.55, 20, 1, true]} />
                      <meshBasicMaterial
                        color={idx % 2 === 0 ? '#F5B82E' : '#FFE399'}
                        transparent
                        opacity={hasFullLighting ? 0.14 : 0.1}
                        side={THREE.DoubleSide}
                        depthWrite={false}
                      />
                    </mesh>
                  </group>
                ),
              )}
            </group>
          )}
        </group>
      </Float>
    </>
  )
}

function EventSetupFallback({ config }: { config: EventSetupConfig }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#08090D] p-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5B82E]/40 bg-[#F5B82E]/10 text-[#F5B82E]">
        <Layers className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold text-white">
        {config.eventType} • {config.venueType} Preview
      </p>
      <p className="text-xs text-[#B8BAC2]">
        Illustrative arrangement for your selected sound, projector, and lighting options.
      </p>
    </div>
  )
}

export function EventSetup3D({ config }: { config: EventSetupConfig }) {
  const { prefersReducedMotion } = useMotionPreference()
  const pointerRef = useRef({ x: 0, y: 0 })

  return (
    <div
      className="relative h-[300px] w-full sm:h-[360px]"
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
      <SafeCanvas
        camera={{ position: [0, 0.8, 5.2], fov: 42 }}
        fallback={<EventSetupFallback config={config} />}
      >
        <EventArrangementScene
          config={config}
          reducedMotion={prefersReducedMotion}
          pointerRef={pointerRef}
        />
      </SafeCanvas>
    </div>
  )
}
