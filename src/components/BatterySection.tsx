import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, BatteryCharging, Power, RefreshCw } from 'lucide-react'
import { type ServiceId } from '@/data/business'
import { Button } from '@/components/ui/Button'

const Battery3D = lazy(() =>
  import('@/components/3d/Battery3D').then((mod) => ({ default: mod.Battery3D })),
)

interface BatterySectionProps {
  onEnquire: (serviceId: ServiceId) => void
}

const POWER_SERVICES = [
  {
    icon: RefreshCw,
    title: 'Battery Servicing',
    text: 'Routine checks and terminal care to keep your backup battery performing smoothly.',
  },
  {
    icon: BatteryCharging,
    title: 'New Battery Installation',
    text: 'Clean replacement and setup for dependable home backup readiness.',
  },
  {
    icon: Power,
    title: 'Inverter Installation',
    text: 'Properly integrated inverter setup for essential lights, fans, and home appliances.',
  },
]

export function BatterySection({ onEnquire }: BatterySectionProps) {
  return (
    <section
      id="battery-inverter"
      className="relative overflow-hidden bg-[#08090D] py-20 sm:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            Battery &amp; Inverter Solutions
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Stay Powered. <span className="gold-gradient-text">Stay Connected.</span>
          </h2>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#B8BAC2]">
            Keep your home prepared for outages with dependable battery
            servicing, new battery setup, and clean inverter installation.
          </p>

          <div className="mt-8 space-y-4">
            {POWER_SERVICES.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-2xl border border-[#F5B82E]/18 bg-[#12141A]/90 p-4 transition-colors hover:border-[#F5B82E]/45"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5B82E]/12 text-[#F5B82E]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#B8BAC2]">
                      {item.text}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => onEnquire('battery-inverter-installation')}
            >
              Enquire Now
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outlineGold"
              onClick={() => onEnquire('battery-servicing')}
            >
              Book Battery Servicing
            </Button>
          </div>
        </motion.div>

        {/* Right 3D Battery & Inverter Showcase */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-4 sm:p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
            <div className="mb-2 flex items-center justify-between px-2 text-xs text-[#B8BAC2]">
              <span className="font-medium text-[#F5B82E]">
                Interactive 3D Inverter &amp; Battery Setup
              </span>
              <span>Move cursor to tilt</span>
            </div>

            <Suspense
              fallback={
                <div className="flex h-[320px] items-center justify-center sm:h-[380px] text-sm text-[#B8BAC2]">
                  Loading 3D Power System...
                </div>
              }
            >
              <Battery3D />
            </Suspense>

            {/* Golden Energy Flow Strip */}
            <div className="mt-2 overflow-hidden rounded-2xl border border-[#F5B82E]/15 bg-[#08090D] px-4 py-3">
              <div className="flex items-center justify-between text-xs text-[#B8BAC2]">
                <span>Inverter Backup Unit</span>
                <span className="font-medium text-[#F5B82E]">Active Energy Flow</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="animate-pulse-energy h-full w-2/3 rounded-full bg-gradient-to-r from-[#B87932] via-[#F5B82E] to-[#FFF2C2]" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
