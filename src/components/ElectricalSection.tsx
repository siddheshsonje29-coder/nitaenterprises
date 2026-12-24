import { motion } from 'framer-motion'
import { ArrowRight, Cable, ShieldCheck, Wrench, Zap } from 'lucide-react'
import { type ServiceId } from '@/data/business'
import { Button } from '@/components/ui/Button'

interface ElectricalSectionProps {
  onEnquire: (serviceId: ServiceId) => void
}

const ELECTRICAL_PILLARS = [
  {
    icon: Wrench,
    title: 'All Types of Electrical Repairs',
    description:
      'Prompt fault diagnosis and practical repairs for switches, outlets, lighting points, and household circuits.',
  },
  {
    icon: Cable,
    title: 'Complete House Wiring',
    description:
      'Neat, safety-conscious residential wiring and rewiring planned around your rooms and everyday appliances.',
  },
  {
    icon: ShieldCheck,
    title: 'Electrical Maintenance Services',
    description:
      'Dependable periodic upkeep and circuit checks to keep your home electrical setup running smoothly.',
  },
]

export function ElectricalSection({ onEnquire }: ElectricalSectionProps) {
  return (
    <section
      id="electrical-solutions"
      className="relative overflow-hidden bg-[#12141A] py-20 sm:py-24"
    >
      {/* Animated Circuit Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid-circuit opacity-45" />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        preserveAspectRatio="none"
        viewBox="0 0 1200 600"
      >
        <path
          d="M0 140 H280 L340 200 H680 L740 120 H1200"
          fill="none"
          stroke="#F5B82E"
          strokeWidth="1.5"
          strokeDasharray="8 10"
        />
        <path
          d="M0 460 H360 L430 390 H820 L890 470 H1200"
          fill="none"
          stroke="#B87932"
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
        <circle cx="340" cy="200" r="5" fill="#F5B82E" />
        <circle cx="740" cy="120" r="5" fill="#F5B82E" />
        <circle cx="430" cy="390" r="5" fill="#B87932" />
      </svg>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Circuit Illustration Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-3xl border border-[#F5B82E]/30 bg-[#08090D] p-7 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
                  <Zap className="h-4 w-4" />
                  Circuit &amp; Wiring Care
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-[#F5B82E] shadow-[0_0_12px_#F5B82E]" />
              </div>

              {/* Stylized SVG House Wiring Diagram */}
              <div className="my-7 rounded-2xl border border-white/8 bg-[#12141A]/80 p-5">
                <svg
                  viewBox="0 0 320 180"
                  className="w-full"
                  role="img"
                  aria-label="Illustrative residential electrical circuit diagram"
                >
                  <rect
                    x="18"
                    y="52"
                    width="284"
                    height="112"
                    rx="12"
                    fill="#08090D"
                    stroke="#F5B82E"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M12 58 L160 12 L308 58"
                    fill="none"
                    stroke="#F5B82E"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Main Distribution Node */}
                  <rect
                    x="44"
                    y="82"
                    width="44"
                    height="52"
                    rx="6"
                    fill="#161922"
                    stroke="#F5B82E"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M66 96 L60 108 H69 L63 120"
                    fill="none"
                    stroke="#F5B82E"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Branching Wiring Lines */}
                  <path
                    d="M88 94 H165 V76 H252"
                    fill="none"
                    stroke="#F5B82E"
                    strokeOpacity="0.85"
                    strokeWidth="2"
                  />
                  <path
                    d="M88 108 H205 V108 H252"
                    fill="none"
                    stroke="#B87932"
                    strokeWidth="2"
                  />
                  <path
                    d="M88 122 H165 V140 H252"
                    fill="none"
                    stroke="#F5B82E"
                    strokeOpacity="0.7"
                    strokeWidth="2"
                  />
                  {/* Room Nodes */}
                  <circle cx="260" cy="76" r="8" fill="#181B24" stroke="#F5B82E" strokeWidth="2" />
                  <circle cx="260" cy="108" r="8" fill="#181B24" stroke="#B87932" strokeWidth="2" />
                  <circle cx="260" cy="140" r="8" fill="#181B24" stroke="#F5B82E" strokeWidth="2" />
                </svg>
              </div>

              <p className="text-xs leading-relaxed text-[#B8BAC2]">
                Safe routing, organized distribution, and practical electrical
                repairs for residential and everyday spaces in Kalyan (West).
              </p>
            </div>
          </motion.div>

          {/* Right Copy & Services */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-7"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
              Electrical Solutions
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Power You Can <span className="gold-gradient-text">Depend On.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#B8BAC2]">
              From everyday troubleshooting to complete house wiring and
              electrical maintenance, we focus on safety, neat execution, and
              dependable results.
            </p>

            <div className="mt-8 grid gap-4">
              {ELECTRICAL_PILLARS.map((pillar) => {
                const Icon = pillar.icon
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 rounded-2xl border border-[#F5B82E]/18 bg-[#08090D]/85 p-5 transition-colors hover:border-[#F5B82E]/50"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5B82E]/12 text-[#F5B82E]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#B8BAC2]">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                size="lg"
                onClick={() => onEnquire('electrical-repairs')}
              >
                Get Electrical Assistance
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outlineGold"
                onClick={() => onEnquire('house-wiring')}
              >
                Enquire for House Wiring
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
