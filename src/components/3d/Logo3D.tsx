import { type RefObject, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { SafeCanvas } from '@/components/3d/SafeCanvas'
import { useMotionPreference } from '@/hooks/useMotionPreference'

function MedallionScene({
  reducedMotion,
  pointerRef,
}: {
  reducedMotion: boolean
  pointerRef: RefObject<{ x: number; y: number }>
}) {
  const groupRef = useRef<THREE.Group>(null)
  const orbitOneRef = useRef<THREE.Mesh>(null)
  const orbitTwoRef = useRef<THREE.Mesh>(null)
  const eqGroupRef = useRef<THREE.Group>(null)

  const rawTexture = useTexture(nitaLogoUrl)

  const logoTexture = useMemo(() => {
    const tex = rawTexture.clone()
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    tex.needsUpdate = true
    return tex
  }, [rawTexture])

  const eqAngles = useMemo(() => {
    const count = 20
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2)
  }, [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)

    if (groupRef.current && !reducedMotion) {
      const targetY = Math.sin(t * 0.65) * 0.24 + pointerRef.current.x * 0.32
      const targetX = Math.cos(t * 0.45) * 0.07 - pointerRef.current.y * 0.2
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY,
        dt * 4,
      )
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        dt * 4,
      )
    }

    if (orbitOneRef.current && !reducedMotion) {
      orbitOneRef.current.rotation.z += dt * 0.3
      orbitOneRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.5) * 0.08
    }

    if (orbitTwoRef.current && !reducedMotion) {
      orbitTwoRef.current.rotation.z -= dt * 0.22
      orbitTwoRef.current.rotation.y = Math.cos(t * 0.4) * 0.22
    }

    if (eqGroupRef.current && !reducedMotion) {
      eqGroupRef.current.children.forEach((child, idx) => {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + idx * 0.6)
        child.scale.y = 0.45 + pulse * 1.1
      })
    }
  })

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#FFF1C9" />
      <pointLight position={[-4, -2, 3]} intensity={1.7} color="#F5B82E" />
      <pointLight position={[3, -3, -2]} intensity={1.3} color="#B87932" />

      <Float
        speed={reducedMotion ? 0 : 1.6}
        rotationIntensity={reducedMotion ? 0 : 0.12}
        floatIntensity={reducedMotion ? 0 : 0.38}
      >
        <group ref={groupRef}>
          <mesh>
            <torusGeometry args={[1.64, 0.07, 16, 64]} />
            <meshStandardMaterial
              color="#F5B82E"
              metalness={0.92}
              roughness={0.18}
              emissive="#B87932"
              emissiveIntensity={0.28}
            />
          </mesh>

          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.61, 1.61, 0.16, 48]} />
            <meshStandardMaterial color="#181A22" metalness={0.82} roughness={0.28} />
          </mesh>

          <mesh position={[0, 0, 0.085]}>
            <circleGeometry args={[1.56, 48]} />
            <meshStandardMaterial map={logoTexture} roughness={0.28} metalness={0.18} />
          </mesh>

          <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[1.56, 48]} />
            <meshStandardMaterial map={logoTexture} roughness={0.28} metalness={0.18} />
          </mesh>

          <group ref={eqGroupRef}>
            {eqAngles.map((angle, index) => {
              const r = 1.98
              const x = Math.cos(angle) * r
              const y = Math.sin(angle) * r
              return (
                <mesh
                  key={index}
                  position={[x, y, -0.18]}
                  rotation={[0, 0, angle - Math.PI / 2]}
                >
                  <boxGeometry args={[0.04, 0.22, 0.04]} />
                  <meshStandardMaterial
                    color={index % 2 === 0 ? '#F5B82E' : '#B87932'}
                    emissive="#F5B82E"
                    emissiveIntensity={0.45}
                    metalness={0.7}
                    roughness={0.25}
                  />
                </mesh>
              )
            })}
          </group>
        </group>
      </Float>

      <mesh ref={orbitOneRef} rotation={[Math.PI / 2.6, 0.25, 0]}>
        <torusGeometry args={[2.32, 0.015, 10, 64]} />
        <meshStandardMaterial
          color="#F5B82E"
          emissive="#F5B82E"
          emissiveIntensity={0.75}
          transparent
          opacity={0.72}
        />
      </mesh>

      <mesh ref={orbitTwoRef} rotation={[-Math.PI / 3.1, -0.35, 0]}>
        <torusGeometry args={[2.52, 0.012, 10, 64]} />
        <meshStandardMaterial
          color="#B87932"
          emissive="#B87932"
          emissiveIntensity={0.65}
          transparent
          opacity={0.55}
        />
      </mesh>

      {!reducedMotion && (
        <Sparkles
          count={24}
          scale={[6, 5, 3]}
          size={2.4}
          speed={0.4}
          opacity={0.7}
          color="#F5B82E"
        />
      )}
    </>
  )
}

function LogoFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative h-64 w-64 sm:h-76 sm:w-76 rounded-full p-1.5 bg-gradient-to-br from-[#F5B82E] via-[#B87932] to-[#F5B82E] shadow-[0_0_50px_rgba(245,184,46,0.2)]">
        <img
          src={nitaLogoUrl}
          alt="Nita Enterprises circular emblem"
          className="h-full w-full rounded-full object-cover"
        />
      </div>
    </div>
  )
}

export function Logo3D() {
  const { prefersReducedMotion, isCompactViewport } = useMotionPreference()
  const pointerRef = useRef({ x: 0, y: 0 })

  return (
    <div
      className="relative h-[320px] w-full sm:h-[400px] lg:h-[470px]"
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
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto h-72 w-72 rounded-full bg-[#F5B82E]/10 blur-2xl"
      />
      <SafeCanvas
        camera={{ position: [0, 0, isCompactViewport ? 6.4 : 5.6], fov: 42 }}
        fallback={<LogoFallback />}
      >
        <MedallionScene
          reducedMotion={prefersReducedMotion}
          pointerRef={pointerRef}
        />
      </SafeCanvas>
    </div>
  )
}
