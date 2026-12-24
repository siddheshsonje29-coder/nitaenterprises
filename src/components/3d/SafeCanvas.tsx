import { Component, type ReactNode, Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, type CanvasProps } from '@react-three/fiber'
import { useMotionPreference } from '@/hooks/useMotionPreference'

interface ErrorBoundaryState {
  hasError: boolean
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

interface SafeCanvasProps extends Omit<CanvasProps, 'children'> {
  children: ReactNode
  fallback: ReactNode
  className?: string
}

export function SafeCanvas({ children, fallback, className, ...props }: SafeCanvasProps) {
  const { hasWebGL, prefersReducedMotion } = useMotionPreference()
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [hasEntered, setHasEntered] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const intersecting = entry.isIntersecting
        setIsVisible(intersecting)
        if (intersecting) {
          setHasEntered(true)
        }
      },
      { rootMargin: '220px 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (!hasWebGL) {
    return <>{fallback}</>
  }

  return (
    <div ref={containerRef} className="h-full w-full pointer-events-none">
      {!hasEntered ? (
        fallback
      ) : (
        <CanvasErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <Canvas
              className={className}
              dpr={[1, 1.25]}
              frameloop={isVisible && !prefersReducedMotion ? 'always' : 'demand'}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
              }}
              {...props}
            >
              {children}
            </Canvas>
          </Suspense>
        </CanvasErrorBoundary>
      )}
    </div>
  )
}
