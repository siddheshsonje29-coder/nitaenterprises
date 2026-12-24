import { useEffect, useState } from 'react'
import { ArrowUp, MessageCircle, Phone } from 'lucide-react'
import { BUSINESS_INFO, buildWhatsAppUrl } from '@/data/business'

export function FloatingActions() {
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const whatsappHref = buildWhatsAppUrl(
    'Hello Nita Enterprises, I would like to enquire about your services.',
  )

  return (
    <>
      {/* Desktop Floating Action Stack */}
      <div className="fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-3 md:flex">
        {showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F5B82E]/40 bg-[#12141A]/90 text-[#F5B82E] shadow-lg backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#F5B82E] cursor-pointer"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        )}

        <a
          href={BUSINESS_INFO.phones[0].href}
          aria-label={`Call ${BUSINESS_INFO.phones[0].display}`}
          className="flex h-12 items-center gap-2 rounded-full border border-[#F5B82E]/45 bg-[#12141A]/95 px-4 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#F5B82E] hover:text-[#F5B82E]"
        >
          <Phone className="h-4 w-4 text-[#F5B82E]" />
          <span>Call Now</span>
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 text-xs font-bold text-[#08090D] shadow-[0_10px_28px_-6px_rgba(245,184,46,0.6)] transition-all hover:-translate-y-0.5"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </a>
      </div>

      {/* Mobile Fixed Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F5B82E]/30 bg-[#08090D]/96 px-3 py-2.5 backdrop-blur-sm md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
          <a
            href={BUSINESS_INFO.phones[0].href}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/45 bg-[#12141A] py-2.5 text-sm font-semibold text-white"
          >
            <Phone className="h-4 w-4 text-[#F5B82E]" />
            Call Now
          </a>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] py-2.5 text-sm font-bold text-[#08090D]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </div>
    </>
  )
}
