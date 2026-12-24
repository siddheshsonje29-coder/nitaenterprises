import { useEffect, useState } from 'react'

function checkWebGL(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function useMotionPreference() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  )
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  )
  const [hasWebGL] = useState(() => checkWebGL())

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotionChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches)
    motionQuery.addEventListener('change', onMotionChange)

    const updateSize = () => setIsCompactViewport(window.innerWidth < 768)
    window.addEventListener('resize', updateSize)

    return () => {
      motionQuery.removeEventListener('change', onMotionChange)
      window.removeEventListener('resize', updateSize)
    }
  }, [])

  return { prefersReducedMotion, isCompactViewport, hasWebGL }
}
