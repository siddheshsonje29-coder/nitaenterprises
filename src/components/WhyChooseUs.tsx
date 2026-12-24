import { motion } from 'framer-motion'
import {
  CheckCircle2,
  HeartHandshake,
  Layers,
  MessageSquareCheck,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { WHY_CHOOSE_POINTS } from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'

const ICON_MAP = {
  layers: Layers,
  sliders: SlidersHorizontal,
  heart: HeartHandshake,
  shield: ShieldCheck,
  check: CheckCircle2,
  message: MessageSquareCheck,
} as const

export function WhyChooseUs() {
  return (
    <section id="why-choose-us" className="relative bg-[#12141A] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Why Choose Nita Enterprises?"
          subtitle="Built around dependable workmanship, transparent communication, and practical service under one trusted name."
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_CHOOSE_POINTS.map((point, index) => {
            const Icon = ICON_MAP[point.iconKey]
            return (
              <motion.div
                key={point.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: index * 0.05 }}
                className="group rounded-3xl border border-[#F5B82E]/18 bg-[#08090D] p-6 gold-border-hover"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#F5B82E]/30 bg-[#F5B82E]/10 text-[#F5B82E] transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {point.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B8BAC2]">
                  {point.description}
                </p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
