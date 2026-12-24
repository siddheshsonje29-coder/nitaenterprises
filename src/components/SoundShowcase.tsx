import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, AudioWaveform, Disc3, Lightbulb, Mic2, Sliders, Speaker } from 'lucide-react'
import { type ServiceId } from '@/data/business'
import { Button } from '@/components/ui/Button'

const Speaker3D = lazy(() =>
  import('@/components/3d/Speaker3D').then((mod) => ({ default: mod.Speaker3D })),
)

const SOUND_ITEMS = [
  { icon: Speaker, title: 'Professional Speakers', text: 'Balanced audio projection for indoor and outdoor gatherings' },
  { icon: Sliders, title: 'Sound Mixers', text: 'Controlled channel balancing for clear vocals and music' },
  { icon: Mic2, title: 'Microphones', text: 'Reliable microphone support for speeches, hosts, and events' },
  { icon: Lightbulb, title: 'Stage Lighting', text: 'Atmospheric lighting to elevate your event stage presence' },
]

interface SoundShowcaseProps {
  onEnquire: (serviceId: ServiceId) => void
}

export function SoundShowcase({ onEnquire }: SoundShowcaseProps) {
  return (
    <section
      id="sound-showcase"
      className="relative overflow-hidden bg-[#12141A] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#F5B82E]/8 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left 3D Sound Showcase */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="order-2 lg:order-1 lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#F5B82E]/25 bg-[#08090D] p-4 sm:p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)]">
            <div className="mb-2 flex items-center justify-between px-2 text-xs text-[#B8BAC2]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F5B82E]">
                <Disc3 className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                Interactive 3D Stage View
              </span>
              <span>Move cursor to tilt</span>
            </div>

            <Suspense
              fallback={
                <div className="flex h-[340px] items-center justify-center sm:h-[400px] text-sm text-[#B8BAC2]">
                  Loading 3D Sound Setup...
                </div>
              }
            >
              <Speaker3D />
            </Suspense>

            {/* Subtle Sound-Wave Footer Bar */}
            <div className="mt-2 flex items-center justify-between rounded-2xl border border-[#F5B82E]/15 bg-[#12141A]/90 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#B8BAC2]">
                <AudioWaveform className="h-4 w-4 text-[#F5B82E]" />
                <span>Audio Equipment &amp; Stage Lighting</span>
              </div>
              <div aria-hidden="true" className="flex h-5 items-end gap-1">
                {[40, 85, 55, 95, 65, 90, 45, 75].map((h, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${h}%`, animationDelay: `${idx * 110}ms` }}
                    className="animate-eq-bar w-1 rounded-full bg-[#F5B82E]"
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Copy & Equipment List */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="order-1 lg:order-2 lg:col-span-6"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            Sound System Rental Showcase
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Feel Every <span className="gold-gradient-text">Beat.</span>
          </h2>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#B8BAC2]">
            From family functions to community celebrations and corporate
            gatherings, Nita Enterprises provides dependable sound and stage
            lighting setups tailored to your venue.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {SOUND_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/8 bg-[#08090D]/80 p-4 transition-colors hover:border-[#F5B82E]/45"
                >
                  <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5B82E]/12 text-[#F5B82E]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B8BAC2]">
                    {item.text}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="mt-8">
            <Button
              size="lg"
              onClick={() => onEnquire('sound-rental')}
            >
              Enquire for Sound Rental
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
