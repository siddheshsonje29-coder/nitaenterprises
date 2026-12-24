import { motion } from 'framer-motion'
import { MessageSquarePlus, Quote } from 'lucide-react'
import { buildWhatsAppUrl } from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'

export function Testimonials() {
  return (
    <section id="testimonials" className="relative bg-[#08090D] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Customer Reviews"
          title="Customer Testimonials"
          subtitle="Genuine feedback from customers served by Nita Enterprises will appear here as verified reviews are shared."
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="mx-auto mt-12 max-w-3xl rounded-3xl border border-dashed border-[#F5B82E]/35 bg-[#12141A]/75 p-8 text-center sm:p-12"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5B82E]/35 bg-[#F5B82E]/10 text-[#F5B82E]">
            <Quote className="h-6 w-6" />
          </div>

          <h3 className="mt-5 text-xl font-bold text-white">
            Verified Customer Reviews Coming Soon
          </h3>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#B8BAC2]">
            We believe in sharing only real feedback from actual clients—never
            placeholder ratings or invented testimonials. Worked with Nita
            Enterprises recently? Share your experience directly with our team.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={buildWhatsAppUrl(
                'Hello Nita Enterprises, I would like to share my review/feedback about your service.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-5 py-3 text-sm font-semibold text-[#08090D] shadow-[0_8px_24px_-6px_rgba(245,184,46,0.5)] transition-transform hover:-translate-y-0.5"
            >
              <MessageSquarePlus className="h-4 w-4" />
              Share Feedback on WhatsApp
            </a>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
            >
              Enquire for a Service
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
