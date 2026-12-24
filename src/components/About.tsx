import { motion } from 'framer-motion'
import { AudioWaveform, BatteryCharging, MonitorPlay, UserCheck, Zap } from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO } from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'

const PILLARS = [
  {
    icon: AudioWaveform,
    title: 'Sound & Lighting',
    text: 'Clear audio & stage lighting setups for occasions',
  },
  {
    icon: MonitorPlay,
    title: 'Projector Rentals',
    text: 'Projector and screen combos for crisp presentations',
  },
  {
    icon: Zap,
    title: 'Electrical Services',
    text: 'Safe house wiring and reliable electrical repairs',
  },
  {
    icon: BatteryCharging,
    title: 'Power Backup',
    text: 'Battery servicing and inverter installations',
  },
]

export function About() {
  return (
    <section id="about" className="relative overflow-hidden bg-[#12141A] py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Introduction */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <SectionHeading
            align="left"
            eyebrow="About Nita Enterprises"
            title="Powering Your Needs. Delivering Reliability."
            subtitle="Nita Enterprises provides sound system and projector rentals, electrical repairs, house wiring, battery servicing and inverter installation. We bring multiple essential services together under one trusted name."
          />

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {PILLARS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#F5B82E]/18 bg-[#08090D]/75 p-4 transition-colors hover:border-[#F5B82E]/45"
                >
                  <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5B82E]/12 text-[#F5B82E]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B8BAC2]">
                    {item.text}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-[#F5B82E]/25 bg-[#08090D] px-4 py-3">
            <UserCheck className="h-5 w-5 text-[#F5B82E]" />
            <div className="text-xs sm:text-sm">
              <span className="text-[#B8BAC2]">Proprietor: </span>
              <span className="font-semibold text-white">{BUSINESS_INFO.owner}</span>
              <span className="mx-2 text-[#F5B82E]">•</span>
              <span className="text-[#B8BAC2]">Kalyan (West), Maharashtra</span>
            </div>
          </div>
        </motion.div>

        {/* Right Electrical / Audio Visual Showcase */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#F5B82E]/25 bg-[#08090D] p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#F5B82E]/12 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-[#B87932]/12 blur-3xl"
            />

            {/* Architectural Audio + Circuit Crest */}
            <div className="relative flex flex-col items-center text-center">
              <div className="relative mb-6 flex items-center justify-center">
                <div className="absolute h-44 w-44 rounded-full border border-dashed border-[#F5B82E]/30 animate-[spin_24s_linear_infinite]" />
                <div className="absolute h-52 w-52 rounded-full border border-[#B87932]/20" />
                <img
                  src={nitaLogoUrl}
                  alt="Nita Enterprises emblem"
                  className="relative h-32 w-32 rounded-full border-2 border-[#F5B82E]/70 object-cover shadow-[0_0_40px_rgba(245,184,46,0.22)]"
                />
              </div>

              <h3 className="text-xl font-bold text-white">
                {BUSINESS_INFO.fullTitle}
              </h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#B8BAC2]">
                One dependable point of contact in Kalyan (West) for event audio
                and projection rentals as well as residential electrical and
                backup power care.
              </p>

              {/* Animated Waveform & Energy Bridge */}
              <div className="mt-7 w-full rounded-2xl border border-[#F5B82E]/15 bg-[#12141A]/90 p-4">
                <div className="flex items-center justify-between text-xs text-[#B8BAC2]">
                  <span className="font-medium text-[#F5B82E]">Audio &amp; Lighting</span>
                  <span>Electrical &amp; Backup</span>
                </div>
                <div className="mt-3 flex h-8 items-center justify-center gap-1.5">
                  {[35, 62, 85, 48, 92, 66, 40, 78, 95, 55, 72, 42, 80, 60].map(
                    (h, idx) => (
                      <span
                        key={idx}
                        style={{ height: `${h}%`, animationDelay: `${idx * 100}ms` }}
                        className="animate-eq-bar w-1.5 rounded-full bg-gradient-to-t from-[#B87932] to-[#F5B82E]"
                      />
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
