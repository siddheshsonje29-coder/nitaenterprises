import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Film, MonitorPlay, Presentation, Sparkles } from 'lucide-react'
import { type ServiceId } from '@/data/business'
import { Button } from '@/components/ui/Button'

const Projector3D = lazy(() =>
  import('@/components/3d/Projector3D').then((mod) => ({ default: mod.Projector3D })),
)

interface ProjectorSectionProps {
  onEnquire: (serviceId: ServiceId) => void
}

export function ProjectorSection({ onEnquire }: ProjectorSectionProps) {
  return (
    <section
      id="projector-rental"
      className="relative overflow-hidden bg-[#08090D] py-20 sm:py-24"
    >
      {/* Dark Auditorium Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(245,184,46,0.12),transparent_52%)]"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-5"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            <Film className="h-3.5 w-3.5" />
            Projector &amp; Screen Rental
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Make Every Presentation{' '}
            <span className="gold-gradient-text">Bigger.</span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-[#B8BAC2]">
            Make meetings, presentations and special occasions more engaging with
            projector and screen rental solutions.
          </p>

          <div className="mt-7 space-y-3">
            {[
              {
                icon: MonitorPlay,
                label: 'Projector & Large Projection Screen Pair',
              },
              {
                icon: Presentation,
                label: 'Ideal for Meetings, Events & Celebrations',
              },
              {
                icon: Sparkles,
                label: 'Can Be Paired With Sound System Rentals',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl border border-white/8 bg-[#12141A]/85 px-4 py-3"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#F5B82E]" />
                  <span className="text-sm text-[#B8BAC2]">{item.label}</span>
                </div>
              )
            })}
          </div>

          <div className="mt-8">
            <Button
              size="lg"
              onClick={() => onEnquire('projector-rental')}
            >
              Book Projector &amp; Screen
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>

        {/* Right 3D Cinematic Projector */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-7"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#F5B82E]/25 bg-gradient-to-b from-[#12141A] to-[#08090D] p-4 sm:p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
            <div className="mb-2 flex items-center justify-between px-2 text-xs text-[#B8BAC2]">
              <span className="font-medium text-[#F5B82E]">
                Dark Auditorium Projection Preview
              </span>
              <span>Move cursor to tilt</span>
            </div>
            <Suspense
              fallback={
                <div className="flex h-[320px] items-center justify-center sm:h-[380px] text-sm text-[#B8BAC2]">
                  Loading 3D Projector...
                </div>
              }
            >
              <Projector3D />
            </Suspense>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
