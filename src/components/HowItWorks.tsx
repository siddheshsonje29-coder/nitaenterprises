import { motion } from 'framer-motion'
import { CheckCircle, ClipboardList, MessageCircle, PhoneCall } from 'lucide-react'
import { PROCESS_STEPS } from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'

const STEP_ICONS = [ClipboardList, PhoneCall, MessageCircle, CheckCircle]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative bg-[#12141A] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Simple Process"
          title="How It Works"
          subtitle="From selecting your service to reliable setup or support in four straightforward steps."
        />

        <div className="relative mt-14">
          {/* Animated Connecting Line (Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-12 hidden h-0.5 bg-white/10 lg:block"
          >
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-gradient-to-r from-[#B87932] via-[#F5B82E] to-[#B87932]"
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((item, idx) => {
              const Icon = STEP_ICONS[idx]
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="relative flex flex-col items-center rounded-3xl border border-[#F5B82E]/20 bg-[#08090D] p-6 text-center gold-border-hover"
                >
                  <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5B82E]/45 bg-[#12141A] text-[#F5B82E] shadow-[0_0_24px_rgba(245,184,46,0.18)]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#F5B82E]">
                    Step {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B8BAC2]">
                    {item.description}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
