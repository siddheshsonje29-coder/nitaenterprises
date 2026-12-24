import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, ArrowRight, X, MessageCircle } from 'lucide-react'
import { SERVICES, type ServiceId, buildWhatsAppUrl } from '@/data/business'
import { Button } from '@/components/ui/Button'

interface ServiceDetailsProps {
  serviceId: ServiceId | null
  onClose: () => void
  onEnquire: (serviceId: ServiceId) => void
}

export function ServiceDetails({
  serviceId,
  onClose,
  onEnquire,
}: ServiceDetailsProps) {
  const service = SERVICES.find((s) => s.id === serviceId) ?? null

  useEffect(() => {
    if (!service) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [service, onClose])

  return (
    <AnimatePresence>
      {service && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[#F5B82E]/35 bg-[#12141A] p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close service details"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#08090D] text-[#B8BAC2] transition-colors hover:border-[#F5B82E]/50 hover:text-[#F5B82E]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
              {service.categoryLabel}
            </span>

            <h3
              id="service-modal-title"
              className="mt-4 text-2xl font-bold text-white sm:text-3xl"
            >
              {service.title}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#F5B82E]">
              {service.shortDescription}
            </p>

            {/* Highlights Row */}
            <div className="mt-5 flex flex-wrap gap-2">
              {service.highlights.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-[#F5B82E]/20 bg-[#08090D] px-3 py-1 text-xs font-medium text-[#B8BAC2]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Service Overview */}
            <div className="mt-6 rounded-2xl border border-white/8 bg-[#08090D]/75 p-4 sm:p-5">
              <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
                Service Overview
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-[#B8BAC2]">
                {service.overview}
              </p>
            </div>

            {/* Benefits */}
            <div className="mt-5">
              <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
                Key Benefits
              </h4>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {service.benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2.5 text-sm text-[#B8BAC2]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B82E]" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Enquiry Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              <Button
                variant="gold"
                onClick={() => {
                  onEnquire(service.id)
                  onClose()
                }}
              >
                {service.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <a
                href={buildWhatsAppUrl(
                  `Hello Nita Enterprises, I would like to enquire about: ${service.title}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-5 text-sm font-medium text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <MessageCircle className="h-4 w-4 text-[#F5B82E]" />
                WhatsApp Enquiry
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
