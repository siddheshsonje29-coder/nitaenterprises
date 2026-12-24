import { useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BatteryCharging,
  Cable,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  MessageCircle,
  MonitorPlay,
  SearchCheck,
  Sparkles,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO, SERVICES, type ServiceId, buildWhatsAppUrl } from '@/data/business'
import { cn } from '@/lib/utils'
import { submitQuotationRequest } from '@/services/quotationApi'
import { Button } from '@/components/ui/Button'

const SERVICE_ICONS: Record<ServiceId, typeof AudioLines> = {
  'sound-rental': AudioLines,
  'projector-rental': MonitorPlay,
  'electrical-repairs': Wrench,
  'house-wiring': Cable,
  'battery-servicing': BatteryCharging,
  'battery-inverter-installation': Zap,
}

const STEPS = [
  { num: 1, title: 'Select Service' },
  { num: 2, title: 'Requirements' },
  { num: 3, title: 'Your Details' },
  { num: 4, title: 'Review & Submit' },
]

interface CustomerFormState {
  fullName: string
  mobile: string
  whatsapp: string
  email: string
  address: string
  preferredDate: string
  message: string
}

export function GetQuotationPage() {
  const [step, setStep] = useState(1)
  const [selectedServiceId, setSelectedServiceId] = useState<ServiceId | ''>('')
  const [requirements, setRequirements] = useState<Record<string, string>>({})
  const [photos, setPhotos] = useState<File[]>([])
  const [customer, setCustomer] = useState<CustomerFormState>({
    fullName: '',
    mobile: '',
    whatsapp: '',
    email: '',
    address: '',
    preferredDate: '',
    message: '',
  })
  const [confirmed, setConfirmed] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedResult, setSubmittedResult] = useState<{
    requestId: string
    serviceTitle: string
    emailNotification: { sent: boolean; reason?: string }
  } | null>(null)

  const selectedService = SERVICES.find((s) => s.id === selectedServiceId) || null

  const setReq = (key: string, value: string) => {
    setErrorMsg(null)
    setRequirements((prev) => ({ ...prev, [key]: value }))
  }

  const handleSelectService = (id: ServiceId) => {
    setErrorMsg(null)
    if (id !== selectedServiceId) {
      setSelectedServiceId(id)
      setRequirements({})
      setPhotos([])
    }
  }

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const valid = files.filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) &&
      f.size <= 5 * 1024 * 1024,
    )
    if (valid.length !== files.length) {
      setErrorMsg('Only JPG, PNG, or WebP images under 5MB each are allowed.')
    } else {
      setErrorMsg(null)
    }
    setPhotos((prev) => [...prev, ...valid].slice(0, 4))
  }

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index))
  }

  const validateStep = (targetStep: number): boolean => {
    setErrorMsg(null)
    if (targetStep === 1 && !selectedServiceId) {
      setErrorMsg('Please select a service to continue.')
      return false
    }

    if (targetStep === 2) {
      if (selectedServiceId === 'sound-rental') {
        if (!requirements.eventType || !requirements.venueType || !requirements.location) {
          setErrorMsg('Please fill in Event Type, Indoor / Outdoor setting, and Event Location.')
          return false
        }
      } else if (selectedServiceId === 'projector-rental') {
        if (!requirements.eventType || !requirements.venueType || !requirements.location) {
          setErrorMsg('Please fill in Event Type, Indoor / Outdoor setting, and Location.')
          return false
        }
      } else if (selectedServiceId === 'electrical-repairs') {
        if (!requirements.problemType || !requirements.propertyType || !requirements.location) {
          setErrorMsg('Please enter the problem type, property type, and location.')
          return false
        }
      } else if (selectedServiceId === 'house-wiring') {
        if (!requirements.propertyType || !requirements.wiringType || !requirements.location) {
          setErrorMsg('Please specify property type, wiring type, and site location.')
          return false
        }
      } else if (selectedServiceId === 'battery-servicing') {
        if (!requirements.batteryType || !requirements.problemDescription) {
          setErrorMsg('Please enter battery type and problem description.')
          return false
        }
      } else if (selectedServiceId === 'battery-inverter-installation') {
        if (!requirements.propertyType || !requirements.appliances || !requirements.location) {
          setErrorMsg('Please specify property type, appliances to power, and location.')
          return false
        }
      }
    }

    if (targetStep === 3) {
      if (!customer.fullName.trim() || customer.fullName.trim().length < 2) {
        setErrorMsg('Please enter your full name.')
        return false
      }
      const mobileDigits = customer.mobile.replace(/\D/g, '')
      if (mobileDigits.length !== 10) {
        setErrorMsg('Please enter a valid 10-digit mobile number.')
        return false
      }
      if (
        customer.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
      ) {
        setErrorMsg('Please enter a valid email address.')
        return false
      }
      if (!customer.address.trim() || customer.address.trim().length < 5) {
        setErrorMsg('Please enter your complete service location / address.')
        return false
      }
    }

    return true
  }

  const goNext = () => {
    if (!validateStep(step)) return
    setStep((s) => Math.min(4, s + 1))
    window.scrollTo({ top: 180, behavior: 'smooth' })
  }

  const goBack = () => {
    setErrorMsg(null)
    setStep((s) => Math.max(1, s - 1))
  }

  async function handleSubmit() {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return
    if (!confirmed) {
      setErrorMsg('Please check the confirmation box before submitting.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    try {
      const formData = new FormData()
      formData.append('serviceId', selectedServiceId)
      formData.append('requirements', JSON.stringify(requirements))
      formData.append('customer', JSON.stringify(customer))
      formData.append('confirmed', 'true')
      photos.forEach((file) => formData.append('photos', file))

      const res = await submitQuotationRequest(formData)
      setSubmittedResult({
        requestId: res.requestId,
        serviceTitle: res.serviceTitle,
        emailNotification: res.emailNotification,
      })
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save your quotation request. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const requirementEntries = Object.entries(requirements).filter(([, val]) =>
    Boolean(String(val).trim()),
  )

  return (
    <div className="min-h-screen bg-[#08090D] text-white">
      {/* Compact Header */}
      <header className="border-b border-[#F5B82E]/20 bg-[#08090D]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src={nitaLogoUrl}
              alt="Nita Enterprises circular logo"
              className="h-10 w-10 rounded-full border border-[#F5B82E]/60 object-cover"
            />
            <div className="leading-tight">
              <span className="block font-[var(--font-display)] text-base font-bold text-white">
                {BUSINESS_INFO.businessName}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[#F5B82E]">
                {BUSINESS_INFO.brandSubtitle}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/track-quotation"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5B82E]/35 bg-[#12141A] px-3.5 py-2 text-xs font-semibold text-[#F5B82E] transition-colors hover:border-[#F5B82E]"
            >
              <SearchCheck className="h-3.5 w-3.5" />
              Track Quotation
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#12141A] px-3.5 py-2 text-xs font-medium text-[#B8BAC2] hover:text-white"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#F5B82E]/15 bg-gradient-to-b from-[#0C0E14] to-[#08090D] py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,184,46,0.12),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/35 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Quotation Request
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Your Requirements.{' '}
            <span className="gold-gradient-text">Our Solutions.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#B8BAC2] sm:text-lg">
            Tell us what you need. Get a quotation tailored to your requirements.
          </p>

          {!submittedResult && (
            <div className="mt-7">
              <Button
                size="lg"
                onClick={() =>
                  document
                    .getElementById('quotation-wizard')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                Start Your Quotation
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Main Wizard or Confirmation */}
      <main id="quotation-wizard" className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        {submittedResult ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-[#F5B82E]/40 bg-[#12141A] p-7 text-center sm:p-10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
              Quotation Request Submitted
            </h2>
            <p className="mt-2 text-sm text-[#B8BAC2]">
              Your request for{' '}
              <strong className="text-white">{submittedResult.serviceTitle}</strong>{' '}
              has been saved securely in our system.
            </p>

            <div className="mx-auto mt-6 max-w-md rounded-2xl border border-[#F5B82E]/40 bg-[#08090D] p-5">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B8BAC2]">
                Your Unique Request ID
              </span>
              <p className="mt-1 font-[var(--font-display)] text-2xl font-extrabold tracking-wider text-[#F5B82E] sm:text-3xl">
                {submittedResult.requestId}
              </p>
              <p className="mt-2 text-xs text-[#B8BAC2]">
                Keep this ID and your mobile number handy to track quotation status.
              </p>
            </div>

            <p className="mt-4 text-xs text-[#B8BAC2]">
              {submittedResult.emailNotification.sent
                ? `Owner notification sent to ${BUSINESS_INFO.email}.`
                : `Saved in system for review by ${BUSINESS_INFO.owner} (Direct email relay not configured on server; use WhatsApp below for immediate attention).`}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  `Hello Nita Enterprises, I just submitted quotation request ${submittedResult.requestId} for ${submittedResult.serviceTitle}. My name is ${customer.fullName}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-5 py-3 text-sm font-semibold text-[#08090D]"
              >
                <MessageCircle className="h-4 w-4" />
                Connect on WhatsApp ({BUSINESS_INFO.whatsappDisplay})
              </a>

              <Link
                to={`/track-quotation?id=${encodeURIComponent(submittedResult.requestId)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-5 py-3 text-sm font-semibold text-white hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <SearchCheck className="h-4 w-4 text-[#F5B82E]" />
                Track Quotation Status
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-5 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
            {/* Progress Stepper */}
            <nav aria-label="Quotation wizard progress" className="mb-8">
              <div className="grid grid-cols-4 gap-2 sm:gap-4">
                {STEPS.map((item) => {
                  const isDone = step > item.num
                  const isCurrent = step === item.num
                  return (
                    <div key={item.num} className="flex flex-col items-center text-center">
                      <div
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-all sm:h-10 sm:w-10 sm:text-sm',
                          isDone
                            ? 'border-[#F5B82E] bg-[#F5B82E] text-[#08090D]'
                            : isCurrent
                              ? 'border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E] shadow-[0_0_16px_rgba(245,184,46,0.35)]'
                              : 'border-white/15 bg-[#08090D] text-[#B8BAC2]',
                        )}
                      >
                        {isDone ? <Check className="h-4 w-4" /> : item.num}
                      </div>
                      <span
                        className={cn(
                          'mt-2 text-[11px] font-medium sm:text-xs',
                          isCurrent || isDone ? 'text-white' : 'text-[#B8BAC2]/65',
                        )}
                      >
                        {item.title}
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  style={{ width: `${(step / 4) * 100}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#B87932] to-[#F5B82E] transition-all duration-300"
                />
              </div>
            </nav>

            {/* Step Content */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Step 1 — Select Service
                  </h2>
                  <p className="mt-1 text-sm text-[#B8BAC2]">
                    Choose the service you want a tailored quotation for.
                  </p>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {SERVICES.map((svc) => {
                      const Icon = SERVICE_ICONS[svc.id]
                      const selected = selectedServiceId === svc.id
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleSelectService(svc.id)}
                          className={cn(
                            'flex items-start gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer',
                            selected
                              ? 'border-[#F5B82E] bg-[#F5B82E]/12 shadow-[0_0_24px_-6px_rgba(245,184,46,0.45)]'
                              : 'border-white/10 bg-[#08090D] hover:border-[#F5B82E]/45',
                          )}
                        >
                          <div
                            className={cn(
                              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                              selected
                                ? 'bg-[#F5B82E] text-[#08090D]'
                                : 'bg-[#F5B82E]/12 text-[#F5B82E]',
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white sm:text-base">
                              {svc.title}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#B8BAC2]">
                              {svc.shortDescription}
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              )}

              {step === 2 && selectedService && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Step 2 — {selectedService.title} Requirements
                  </h2>
                  <p className="mt-1 text-sm text-[#B8BAC2]">
                    Provide the details specific to your selected service.
                  </p>

                  <div className="mt-6 space-y-4">
                    {selectedServiceId === 'sound-rental' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldInput
                          label="Event Type *"
                          value={requirements.eventType || ''}
                          onChange={(v) => setReq('eventType', v)}
                          placeholder="e.g. Wedding, Birthday, Corporate"
                        />
                        <FieldInput
                          label="Event Date"
                          type="date"
                          value={requirements.eventDate || ''}
                          onChange={(v) => setReq('eventDate', v)}
                        />
                        <FieldSelect
                          label="Indoor / Outdoor *"
                          value={requirements.venueType || ''}
                          onChange={(v) => setReq('venueType', v)}
                          options={['Indoor', 'Outdoor', 'Both']}
                        />
                        <FieldInput
                          label="Expected Audience"
                          value={requirements.expectedAudience || ''}
                          onChange={(v) => setReq('expectedAudience', v)}
                          placeholder="e.g. 150 guests"
                        />
                        <FieldInput
                          label="Speaker Requirements"
                          value={requirements.speakerRequirements || ''}
                          onChange={(v) => setReq('speakerRequirements', v)}
                          placeholder="e.g. Pair of PA speakers / Bass"
                        />
                        <FieldInput
                          label="Microphone Requirements"
                          value={requirements.microphoneRequirements || ''}
                          onChange={(v) => setReq('microphoneRequirements', v)}
                          placeholder="e.g. 2 wireless mics"
                        />
                        <FieldInput
                          label="Lighting Requirements"
                          value={requirements.lightingRequirements || ''}
                          onChange={(v) => setReq('lightingRequirements', v)}
                          placeholder="e.g. Stage wash / ambient lights"
                        />
                        <FieldInput
                          label="Event Duration"
                          value={requirements.duration || ''}
                          onChange={(v) => setReq('duration', v)}
                          placeholder="e.g. 5 hours"
                        />
                        <FieldInput
                          label="Event Location *"
                          className="sm:col-span-2"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Venue name & area in Kalyan"
                        />
                        <FieldTextarea
                          label="Additional Requirements"
                          className="sm:col-span-2"
                          value={requirements.additionalRequirements || ''}
                          onChange={(v) => setReq('additionalRequirements', v)}
                          placeholder="Any special sound, DJ mixer, or setup timing notes"
                        />
                      </div>
                    )}

                    {selectedServiceId === 'projector-rental' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldInput
                          label="Event Type *"
                          value={requirements.eventType || ''}
                          onChange={(v) => setReq('eventType', v)}
                          placeholder="e.g. Meeting, Wedding Screening, Presentation"
                        />
                        <FieldInput
                          label="Event Date"
                          type="date"
                          value={requirements.eventDate || ''}
                          onChange={(v) => setReq('eventDate', v)}
                        />
                        <FieldSelect
                          label="Indoor / Outdoor *"
                          value={requirements.venueType || ''}
                          onChange={(v) => setReq('venueType', v)}
                          options={['Indoor', 'Outdoor']}
                        />
                        <FieldInput
                          label="Screen Size Preference"
                          value={requirements.screenSize || ''}
                          onChange={(v) => setReq('screenSize', v)}
                          placeholder="e.g. Standard / Large auditorium screen"
                        />
                        <FieldInput
                          label="Projector Requirement"
                          value={requirements.projectorRequirement || ''}
                          onChange={(v) => setReq('projectorRequirement', v)}
                          placeholder="e.g. Projector + HDMI / Laptop setup"
                        />
                        <FieldInput
                          label="Duration"
                          value={requirements.duration || ''}
                          onChange={(v) => setReq('duration', v)}
                          placeholder="e.g. 4 hours / Full day"
                        />
                        <FieldInput
                          label="Location *"
                          className="sm:col-span-2"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Venue name & area"
                        />
                        <FieldTextarea
                          label="Additional Requirements"
                          className="sm:col-span-2"
                          value={requirements.additionalRequirements || ''}
                          onChange={(v) => setReq('additionalRequirements', v)}
                          placeholder="Need sound speakers paired with the projector?"
                        />
                      </div>
                    )}

                    {selectedServiceId === 'electrical-repairs' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldInput
                          label="Type of Electrical Problem *"
                          value={requirements.problemType || ''}
                          onChange={(v) => setReq('problemType', v)}
                          placeholder="e.g. MCB tripping, switchboard fault, short circuit"
                        />
                        <FieldSelect
                          label="Property Type *"
                          value={requirements.propertyType || ''}
                          onChange={(v) => setReq('propertyType', v)}
                          options={['Home', 'Shop', 'Office', 'Other']}
                        />
                        <FieldInput
                          label="Location *"
                          className="sm:col-span-2"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Area / building details"
                        />
                        <FieldTextarea
                          label="Problem Description"
                          className="sm:col-span-2"
                          value={requirements.description || ''}
                          onChange={(v) => setReq('description', v)}
                          placeholder="Describe the electrical issue"
                        />
                        <PhotoUploadBox
                          photos={photos}
                          onChange={handlePhotoChange}
                          onRemove={removePhoto}
                        />
                      </div>
                    )}

                    {selectedServiceId === 'house-wiring' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldSelect
                          label="Property Type *"
                          value={requirements.propertyType || ''}
                          onChange={(v) => setReq('propertyType', v)}
                          options={['Apartment / Flat', 'Independent House', 'Shop', 'Office']}
                        />
                        <FieldSelect
                          label="Wiring Type *"
                          value={requirements.wiringType || ''}
                          onChange={(v) => setReq('wiringType', v)}
                          options={['New Wiring', 'Replacement Wiring', 'Partial Extension']}
                        />
                        <FieldInput
                          label="Approximate Area"
                          value={requirements.approximateArea || ''}
                          onChange={(v) => setReq('approximateArea', v)}
                          placeholder="e.g. 750 sq. ft."
                        />
                        <FieldInput
                          label="Number of Rooms"
                          value={requirements.numberOfRooms || ''}
                          onChange={(v) => setReq('numberOfRooms', v)}
                          placeholder="e.g. 2 BHK / 4 rooms"
                        />
                        <FieldInput
                          label="Site Location *"
                          className="sm:col-span-2"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Site area / address"
                        />
                        <FieldTextarea
                          label="Additional Requirements"
                          className="sm:col-span-2"
                          value={requirements.additionalRequirements || ''}
                          onChange={(v) => setReq('additionalRequirements', v)}
                          placeholder="Inverter line wiring, AC points, MCB board notes, etc."
                        />
                      </div>
                    )}

                    {selectedServiceId === 'battery-servicing' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldSelect
                          label="Battery Type *"
                          value={requirements.batteryType || ''}
                          onChange={(v) => setReq('batteryType', v)}
                          options={['Inverter Tubular Battery', 'Flat Plate Battery', 'Other Backup Battery']}
                        />
                        <FieldInput
                          label="Battery Brand"
                          value={requirements.batteryBrand || ''}
                          onChange={(v) => setReq('batteryBrand', v)}
                          placeholder="Enter your existing battery brand"
                        />
                        <FieldInput
                          label="Existing Battery Age (Optional)"
                          value={requirements.batteryAge || ''}
                          onChange={(v) => setReq('batteryAge', v)}
                          placeholder="e.g. 2 years"
                        />
                        <FieldInput
                          label="Service Location"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Area in Kalyan"
                        />
                        <FieldTextarea
                          label="Problem Description *"
                          className="sm:col-span-2"
                          value={requirements.problemDescription || ''}
                          onChange={(v) => setReq('problemDescription', v)}
                          placeholder="Low backup time, charging issue, terminal corrosion, distilled water check, etc."
                        />
                        <PhotoUploadBox
                          photos={photos}
                          onChange={handlePhotoChange}
                          onRemove={removePhoto}
                        />
                      </div>
                    )}

                    {selectedServiceId === 'battery-inverter-installation' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FieldSelect
                          label="Property Type *"
                          value={requirements.propertyType || ''}
                          onChange={(v) => setReq('propertyType', v)}
                          options={['Home', 'Shop', 'Office']}
                        />
                        <FieldInput
                          label="Required Backup Duration"
                          value={requirements.backupDuration || ''}
                          onChange={(v) => setReq('backupDuration', v)}
                          placeholder="e.g. 3–4 hours"
                        />
                        <FieldSelect
                          label="Existing Inverter?"
                          value={requirements.existingInverter || ''}
                          onChange={(v) => setReq('existingInverter', v)}
                          options={['No', 'Yes']}
                        />
                        <FieldSelect
                          label="Existing Battery?"
                          value={requirements.existingBattery || ''}
                          onChange={(v) => setReq('existingBattery', v)}
                          options={['No', 'Yes']}
                        />
                        <FieldInput
                          label="Appliances to Be Powered *"
                          className="sm:col-span-2"
                          value={requirements.appliances || ''}
                          onChange={(v) => setReq('appliances', v)}
                          placeholder="e.g. 4 lights, 3 fans, Wi-Fi router, TV"
                        />
                        <FieldInput
                          label="Location *"
                          className="sm:col-span-2"
                          value={requirements.location || ''}
                          onChange={(v) => setReq('location', v)}
                          placeholder="Area / building details"
                        />
                        <FieldTextarea
                          label="Additional Requirements"
                          className="sm:col-span-2"
                          value={requirements.additionalRequirements || ''}
                          onChange={(v) => setReq('additionalRequirements', v)}
                          placeholder="Wiring notes or preferred installation schedule"
                        />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Step 3 — Customer Information
                  </h2>
                  <p className="mt-1 text-sm text-[#B8BAC2]">
                    Enter your contact and service address details so we can prepare your quotation.
                  </p>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <FieldInput
                      label="Full Name *"
                      value={customer.fullName}
                      onChange={(v) => setCustomer((c) => ({ ...c, fullName: v }))}
                      placeholder="Enter your full name"
                    />
                    <FieldInput
                      label="Mobile Number *"
                      type="tel"
                      value={customer.mobile}
                      onChange={(v) => setCustomer((c) => ({ ...c, mobile: v }))}
                      placeholder="10-digit mobile number"
                    />
                    <FieldInput
                      label="WhatsApp Number (Optional)"
                      type="tel"
                      value={customer.whatsapp}
                      onChange={(v) => setCustomer((c) => ({ ...c, whatsapp: v }))}
                      placeholder="If different from mobile"
                    />
                    <FieldInput
                      label="Email Address (Optional)"
                      type="email"
                      value={customer.email}
                      onChange={(v) => setCustomer((c) => ({ ...c, email: v }))}
                      placeholder="To receive quotation PDF by email"
                    />
                    <FieldInput
                      label="Preferred Service Date"
                      type="date"
                      value={customer.preferredDate}
                      onChange={(v) => setCustomer((c) => ({ ...c, preferredDate: v }))}
                    />
                    <FieldInput
                      label="Complete Service Location *"
                      value={customer.address}
                      onChange={(v) => setCustomer((c) => ({ ...c, address: v }))}
                      placeholder="Flat/Shop No., Building, Area, Kalyan"
                    />
                    <FieldTextarea
                      label="Additional Message"
                      className="sm:col-span-2"
                      value={customer.message}
                      onChange={(v) => setCustomer((c) => ({ ...c, message: v }))}
                      placeholder="Any timing preferences or additional instructions"
                    />
                  </div>
                </motion.div>
              )}

              {step === 4 && selectedService && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                >
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    Step 4 — Review &amp; Submit
                  </h2>
                  <p className="mt-1 text-sm text-[#B8BAC2]">
                    Review your submitted requirements before sending your quotation request.
                  </p>

                  <div className="mt-6 space-y-4">
                    {/* Selected Service Summary */}
                    <div className="rounded-2xl border border-white/10 bg-[#08090D] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                          Selected Service
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B82E] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      <p className="mt-1 text-base font-bold text-white">
                        {selectedService.title}
                      </p>
                    </div>

                    {/* Requirements Summary */}
                    <div className="rounded-2xl border border-white/10 bg-[#08090D] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                          Service Requirements
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B82E] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                        {requirementEntries.map(([k, v]) => (
                          <div key={k}>
                            <dt className="capitalize text-[#B8BAC2]">
                              {k.replace(/([A-Z])/g, ' $1')}:
                            </dt>
                            <dd className="font-medium text-white">{v}</dd>
                          </div>
                        ))}
                        {photos.length > 0 && (
                          <div className="sm:col-span-2">
                            <dt className="text-[#B8BAC2]">Attached Photos:</dt>
                            <dd className="font-medium text-white">
                              {photos.map((p) => p.name).join(', ')}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {/* Customer Info Summary */}
                    <div className="rounded-2xl border border-white/10 bg-[#08090D] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                          Customer Information
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B82E] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                      </div>
                      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                        <div>
                          <dt className="text-[#B8BAC2]">Full Name:</dt>
                          <dd className="font-medium text-white">{customer.fullName}</dd>
                        </div>
                        <div>
                          <dt className="text-[#B8BAC2]">Mobile:</dt>
                          <dd className="font-medium text-white">{customer.mobile}</dd>
                        </div>
                        {customer.whatsapp && (
                          <div>
                            <dt className="text-[#B8BAC2]">WhatsApp:</dt>
                            <dd className="font-medium text-white">{customer.whatsapp}</dd>
                          </div>
                        )}
                        {customer.email && (
                          <div>
                            <dt className="text-[#B8BAC2]">Email:</dt>
                            <dd className="font-medium text-white">{customer.email}</dd>
                          </div>
                        )}
                        {customer.preferredDate && (
                          <div>
                            <dt className="text-[#B8BAC2]">Preferred Date:</dt>
                            <dd className="font-medium text-white">{customer.preferredDate}</dd>
                          </div>
                        )}
                        <div className="sm:col-span-2">
                          <dt className="text-[#B8BAC2]">Service Location:</dt>
                          <dd className="font-medium text-white">{customer.address}</dd>
                        </div>
                        {customer.message && (
                          <div className="sm:col-span-2">
                            <dt className="text-[#B8BAC2]">Additional Message:</dt>
                            <dd className="font-medium text-white">{customer.message}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {/* Confirmation Checkbox */}
                    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#F5B82E]/30 bg-[#08090D] p-4 text-sm text-white">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => {
                          setConfirmed(e.target.checked)
                          setErrorMsg(null)
                        }}
                        className="mt-1 h-4 w-4 accent-[#F5B82E]"
                      />
                      <span>I confirm that the provided information is correct.</span>
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Validation / Server Error */}
            {errorMsg && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
              >
                {errorMsg}
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
              {step > 1 ? (
                <Button variant="outlineGold" onClick={goBack} disabled={submitting}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <Button onClick={goNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button size="lg" onClick={handleSubmit} disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving Request...
                    </>
                  ) : (
                    <>
                      Submit Quotation Request
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none"
      />
    </div>
  )
}

function FieldSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  )
}

function FieldTextarea({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        {label}
      </label>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-y rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
      />
    </div>
  )
}

function PhotoUploadBox({
  photos,
  onChange,
  onRemove,
}: {
  photos: File[]
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  onRemove: (idx: number) => void
}) {
  return (
    <div className="sm:col-span-2">
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        Upload Photographs (Optional — Max 4 JPG/PNG/WebP up to 5MB each)
      </label>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#F5B82E]/35 bg-[#08090D] px-4 py-5 text-center transition-colors hover:border-[#F5B82E]">
        <Upload className="h-5 w-5 text-[#F5B82E]" />
        <span className="mt-2 text-xs font-medium text-white">
          Click to upload photos
        </span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={onChange}
          className="hidden"
        />
      </label>
      {photos.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {photos.map((file, idx) => (
            <span
              key={`${file.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5B82E]/30 bg-[#08090D] px-3 py-1 text-xs text-white"
            >
              {file.name}
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label={`Remove ${file.name}`}
                className="text-[#B8BAC2] hover:text-rose-400 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
