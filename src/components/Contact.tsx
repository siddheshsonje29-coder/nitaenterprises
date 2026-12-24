import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  User,
} from 'lucide-react'
import {
  BUSINESS_INFO,
  SERVICES,
  buildWhatsAppUrl,
} from '@/data/business'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { Button } from '@/components/ui/Button'

interface ContactProps {
  selectedServiceId: string
  onServiceChange: (value: string) => void
}

interface FormErrors {
  name?: string
  mobile?: string
  service?: string
  details?: string
}

export function Contact({ selectedServiceId, onServiceChange }: ContactProps) {
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [details, setDetails] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState<string | null>(
    null,
  )

  const service = selectedServiceId

  const selectedServiceTitle =
    SERVICES.find((s) => s.id === service)?.title ?? service

  function validate(): FormErrors {
    const nextErrors: FormErrors = {}
    if (!name.trim() || name.trim().length < 2) {
      nextErrors.name = 'Please enter your name.'
    }
    const digitsOnly = mobile.replace(/\D/g, '')
    if (digitsOnly.length < 10 || digitsOnly.length > 13) {
      nextErrors.mobile = 'Please enter a valid 10-digit mobile number.'
    }
    if (!service) {
      nextErrors.service = 'Please select a service.'
    }
    if (!details.trim() || details.trim().length < 5) {
      nextErrors.details = 'Please share brief requirement details.'
    }
    return nextErrors
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const message = [
      `Hello Nita Enterprises,`,
      `I would like to enquire about: *${selectedServiceTitle}*`,
      ``,
      `*Name:* ${name.trim()}`,
      `*Mobile:* ${mobile.trim()}`,
      `*Requirement:* ${details.trim()}`,
    ].join('\n')

    const url = buildWhatsAppUrl(message)
    setSubmittedWhatsAppUrl(url)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(
    BUSINESS_INFO.mapsQuery,
  )}&output=embed`

  return (
    <section id="contact" className="relative bg-[#08090D] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Contact & Bookings"
          title="Get in Touch With Nita Enterprises"
          subtitle="Call directly, message on WhatsApp, or send your requirement details below."
        />

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          {/* Left Business Details & Map */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="space-y-6 lg:col-span-5"
          >
            <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 sm:p-7">
              <h3 className="text-xl font-bold text-white">
                {BUSINESS_INFO.fullTitle}
              </h3>
              <div className="mt-2 flex items-center gap-2 text-sm text-[#B8BAC2]">
                <User className="h-4 w-4 text-[#F5B82E]" />
                <span>
                  Owner: <strong className="text-white">{BUSINESS_INFO.owner}</strong>
                </span>
              </div>

              {/* Click-to-call buttons for both phone numbers */}
              <div className="mt-6 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
                  Call Directly
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {BUSINESS_INFO.phones.map((phone) => (
                    <a
                      key={phone.display}
                      href={phone.href}
                      className="flex items-center gap-2.5 rounded-xl border border-[#F5B82E]/30 bg-[#08090D] px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-[#F5B82E]" />
                      <span>{phone.display}</span>
                    </a>
                  ))}
                </div>
              </div>

              {/* WhatsApp & Email Buttons */}
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                <a
                  href={buildWhatsAppUrl(
                    'Hello Nita Enterprises, I would like to enquire about your services.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-3 text-sm font-semibold text-[#08090D] transition-transform hover:-translate-y-0.5"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp ({BUSINESS_INFO.whatsappDisplay})
                </a>
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/30 bg-[#08090D] px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
                >
                  <Mail className="h-4 w-4 text-[#F5B82E]" />
                  Email Us
                </a>
              </div>

              {/* Email & Address Text */}
              <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm text-[#B8BAC2]">
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="flex items-center gap-2.5 hover:text-[#F5B82E] transition-colors"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#F5B82E]" />
                  <span className="break-all">{BUSINESS_INFO.email}</span>
                </a>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B82E]" />
                  <address className="not-italic leading-relaxed">
                    {BUSINESS_INFO.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
              </div>
            </div>

            {/* Embedded Google Map */}
            <div className="overflow-hidden rounded-3xl border border-[#F5B82E]/25 bg-[#12141A]">
              <iframe
                title="Nita Enterprises Location Map — Kalyan (West)"
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-60 w-full border-0"
              />
            </div>
          </motion.div>

          {/* Right Contact Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7"
          >
            <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.8)]">
              <h3 className="text-2xl font-bold text-white">
                Send a Service Enquiry
              </h3>
              <p className="mt-2 text-sm text-[#B8BAC2]">
                Fill in your details and submit to open a pre-filled WhatsApp
                enquiry directly to our confirmed number ({BUSINESS_INFO.whatsappDisplay}).
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  {/* Customer Name */}
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
                    >
                      Customer Name *
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }))
                      }}
                      placeholder="Enter your full name"
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-4 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs text-amber-400">{errors.name}</p>
                    )}
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label
                      htmlFor="mobile-number"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="mobile-number"
                      type="tel"
                      inputMode="tel"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value)
                        if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }))
                      }}
                      placeholder="e.g. 98XXXXXXXX"
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-4 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
                    />
                    {errors.mobile && (
                      <p className="mt-1.5 text-xs text-amber-400">{errors.mobile}</p>
                    )}
                  </div>
                </div>

                {/* Select Service */}
                <div>
                  <label
                    htmlFor="select-service"
                    className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
                  >
                    Select Service *
                  </label>
                  <select
                    id="select-service"
                    value={service}
                    onChange={(e) => {
                      onServiceChange(e.target.value)
                      setSubmittedWhatsAppUrl(null)
                      if (errors.service) setErrors((prev) => ({ ...prev, service: undefined }))
                    }}
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-4 py-3 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                  >
                    <option value="">Choose a service...</option>
                    {SERVICES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                    <option value="Multiple / Combined Enquiry">
                      Multiple / Combined Enquiry
                    </option>
                  </select>
                  {errors.service && (
                    <p className="mt-1.5 text-xs text-amber-400">{errors.service}</p>
                  )}
                </div>

                {/* Requirement Details */}
                <div>
                  <label
                    htmlFor="requirement-details"
                    className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
                  >
                    Requirement Details *
                  </label>
                  <textarea
                    id="requirement-details"
                    rows={4}
                    value={details}
                    onChange={(e) => {
                      setDetails(e.target.value)
                      if (errors.details) setErrors((prev) => ({ ...prev, details: undefined }))
                    }}
                    placeholder="Share your event date, venue area in Kalyan, or electrical / inverter requirement..."
                    className="w-full resize-y rounded-xl border border-white/12 bg-[#08090D] px-4 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
                  />
                  {errors.details && (
                    <p className="mt-1.5 text-xs text-amber-400">{errors.details}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button type="submit" size="lg">
                    <Send className="h-4 w-4" />
                    Send Enquiry on WhatsApp
                  </Button>
                  <a
                    href={`mailto:${BUSINESS_INFO.email}?subject=${encodeURIComponent(
                      `Service Enquiry: ${selectedServiceTitle || 'Nita Enterprises'}`,
                    )}&body=${encodeURIComponent(
                      `Name: ${name}\nMobile: ${mobile}\nService: ${selectedServiceTitle}\nDetails: ${details}`,
                    )}`}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/35 bg-[#08090D] px-5 text-sm font-medium text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
                  >
                    <Mail className="h-4 w-4 text-[#F5B82E]" />
                    Or Send via Email
                  </a>
                </div>
              </form>

              {/* Honest WhatsApp Handoff Confirmation */}
              {submittedWhatsAppUrl && (
                <div
                  role="status"
                  className="mt-6 rounded-2xl border border-[#F5B82E]/45 bg-[#08090D] p-5"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#F5B82E]" />
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        WhatsApp Enquiry Prepared for {BUSINESS_INFO.whatsappDisplay}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#B8BAC2]">
                        Your enquiry message for{' '}
                        <span className="font-medium text-white">
                          {selectedServiceTitle}
                        </span>{' '}
                        has been opened in WhatsApp. Please tap Send in WhatsApp
                        to complete delivery. If the window did not open, use
                        the button below.
                      </p>
                      <a
                        href={submittedWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B82E] hover:underline"
                      >
                        Open WhatsApp Message
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
