import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AudioLines,
  BatteryCharging,
  Cable,
  MonitorPlay,
  Wrench,
  Zap,
  ArrowUpRight,
} from 'lucide-react'
import { SERVICES, type ServiceId } from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { ServiceDetails } from '@/components/ServiceDetails'

const SERVICE_ICONS: Record<ServiceId, typeof AudioLines> = {
  'sound-rental': AudioLines,
  'projector-rental': MonitorPlay,
  'electrical-repairs': Wrench,
  'house-wiring': Cable,
  'battery-servicing': BatteryCharging,
  'battery-inverter-installation': Zap,
}

interface ServicesProps {
  onSelectServiceForEnquiry: (serviceId: ServiceId) => void
}

export function Services({ onSelectServiceForEnquiry }: ServicesProps) {
  const [activeServiceId, setActiveServiceId] = useState<ServiceId | null>(null)

  return (
    <section id="services" className="relative bg-[#08090D] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Our Services"
          title="Complete Audio, Projection, Electrical & Power Solutions"
          subtitle="Select any service to explore details or send a direct enquiry."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service, index) => {
            const Icon = SERVICE_ICONS[service.id]
            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-6 sm:p-7 gold-border-hover hover:-translate-y-1.5"
              >
                {/* Top Metallic Corner Sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#F5B82E]/8 blur-2xl transition-opacity duration-300 group-hover:bg-[#F5B82E]/16"
                />

                <div>
                  {/* 3D-Styled Icon Emblem */}
                  <div className="flex items-center justify-between">
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5B82E]/35 bg-gradient-to-br from-[#1B1E28] to-[#0B0C10] text-[#F5B82E] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_10px_24px_-8px_rgba(245,184,46,0.35)] transition-transform duration-300 group-hover:scale-105">
                      <Icon className="h-7 w-7" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8BAC2]/70">
                      0{index + 1}
                    </span>
                  </div>

                  <h3 className="mt-6 text-lg font-bold uppercase tracking-wide text-white group-hover:text-[#F5B82E] transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B8BAC2]">
                    {service.shortDescription}
                  </p>

                  {/* Visual Component Tags */}
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {service.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/8 bg-[#08090D]/80 px-2.5 py-1 text-[11px] font-medium text-[#B8BAC2]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-7 flex items-center gap-3 border-t border-white/8 pt-5">
                  <button
                    type="button"
                    onClick={() => setActiveServiceId(service.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#F5B82E]/35 bg-[#08090D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E] cursor-pointer"
                  >
                    Explore
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectServiceForEnquiry(service.id)}
                    className="inline-flex flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-2.5 text-xs font-semibold text-[#08090D] transition-all hover:brightness-110 cursor-pointer"
                  >
                    Enquire
                  </button>
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>

      <ServiceDetails
        serviceId={activeServiceId}
        onClose={() => setActiveServiceId(null)}
        onEnquire={onSelectServiceForEnquiry}
      />
    </section>
  )
}
