import { useMemo, useState } from 'react'
import { Check, CheckCircle2, Copy, ExternalLink, MessageCircle, Sparkles } from 'lucide-react'
import { BUSINESS_INFO, buildWhatsAppUrl } from '@/data/business'
import { smartEnquiryRepository } from '@/services/enquiryRepository'
import type { EventSetupConfig, PowerBackupConfig } from '@/types/admin'
import { Button } from '@/components/ui/Button'

interface SmartEnquiryGeneratorProps {
  activeMode: 'event' | 'power'
  eventConfig: EventSetupConfig
  powerConfig: PowerBackupConfig
}

export function SmartEnquiryGenerator({
  activeMode,
  eventConfig,
  powerConfig,
}: SmartEnquiryGeneratorProps) {
  const [customerName, setCustomerName] = useState('')
  const [customerArea, setCustomerArea] = useState('')
  const [copied, setCopied] = useState(false)
  const [dispatchedUrl, setDispatchedUrl] = useState<string | null>(null)

  const summary = useMemo(() => {
    const cleanName = customerName.trim()
    const cleanArea = customerArea.trim()

    if (activeMode === 'event') {
      const eventLabel =
        eventConfig.eventType === 'Other Event' && eventConfig.customEventName.trim()
          ? `Other (${eventConfig.customEventName.trim()})`
          : eventConfig.eventType

      const selectedServices: string[] = []
      if (eventConfig.soundRequirement !== 'Not Required') {
        selectedServices.push('Sound System on Rent')
      }
      if (eventConfig.projectorRequirement !== 'Not Required') {
        selectedServices.push('Projector & Screen on Rent')
      }
      if (eventConfig.lightingRequirement !== 'Not Required') {
        selectedServices.push('Stage Lighting')
      }
      if (selectedServices.length === 0) {
        selectedServices.push('Event Setup Consultation')
      }

      const lines = [
        `Hello Nita Enterprises,`,
        `I generated an *Event Setup Enquiry* via Nita Smart Experience:`,
        ``,
        ...(cleanName ? [`*Name:* ${cleanName}`] : []),
        ...(cleanArea ? [`*Location / Area:* ${cleanArea}`] : []),
        `*Selected Services:* ${selectedServices.join(', ')}`,
        `*Event Type:* ${eventLabel}`,
        `*Venue:* ${eventConfig.venueType}`,
        `*Expected Audience:* ${eventConfig.audienceRange}`,
        `*Sound Requirement:* ${eventConfig.soundRequirement}`,
        `*Projector & Screen:* ${eventConfig.projectorRequirement}`,
        `*Lighting:* ${eventConfig.lightingRequirement}`,
        ...(eventConfig.eventDate ? [`*Preferred Date:* ${eventConfig.eventDate}`] : []),
        ...(eventConfig.additionalNotes.trim()
          ? [`*Additional Details:* ${eventConfig.additionalNotes.trim()}`]
          : []),
        ``,
        `Please confirm availability and guide me on the suitable setup.`,
      ]

      return {
        source: 'event-setup-builder' as const,
        requirementTitle: `Event Setup (${eventLabel})`,
        selectedServices,
        preferredDate: eventConfig.eventDate,
        detailsSummary: `${eventConfig.venueType} • ${eventConfig.audienceRange} guests • Sound: ${eventConfig.soundRequirement} • Projector: ${eventConfig.projectorRequirement} • Lighting: ${eventConfig.lightingRequirement}`,
        additionalInfo: eventConfig.additionalNotes.trim(),
        whatsappMessage: lines.join('\n'),
      }
    }

    const selectedServices =
      powerConfig.existingSetup === 'Have Both (Need Servicing / Checkup)'
        ? ['Battery Servicing']
        : ['New Battery & Inverter Installation', 'Battery Servicing']

    const appliancesText =
      powerConfig.appliances.length > 0
        ? powerConfig.appliances.join(', ')
        : 'Not specified'

    const lines = [
      `Hello Nita Enterprises,`,
      `I generated a *Power Backup Enquiry* via Nita Smart Experience:`,
      ``,
      ...(cleanName ? [`*Name:* ${cleanName}`] : []),
      ...(cleanArea ? [`*Location / Area:* ${cleanArea}`] : []),
      `*Selected Service:* ${selectedServices.join(' / ')}`,
      `*Property Type:* ${powerConfig.propertyType}`,
      `*Appliances to Power:* ${appliancesText}`,
      `*Usage Duration:* ${powerConfig.usageDuration}`,
      `*Existing Setup:* ${powerConfig.existingSetup}`,
      ...(powerConfig.preferredDate
        ? [`*Preferred Date:* ${powerConfig.preferredDate}`]
        : []),
      ...(powerConfig.additionalNotes.trim()
        ? [`*Additional Details:* ${powerConfig.additionalNotes.trim()}`]
        : []),
      ``,
      `Please review and advise on the suitable battery/inverter solution.`,
    ]

    return {
      source: 'power-backup-assistant' as const,
      requirementTitle: `Power Backup (${powerConfig.propertyType})`,
      selectedServices,
      preferredDate: powerConfig.preferredDate,
      detailsSummary: `${powerConfig.propertyType} • ${powerConfig.usageDuration} • Existing: ${powerConfig.existingSetup} • Appliances: ${appliancesText}`,
      additionalInfo: powerConfig.additionalNotes.trim(),
      whatsappMessage: lines.join('\n'),
    }
  }, [activeMode, eventConfig, powerConfig, customerName, customerArea])

  function handleSendWhatsApp() {
    smartEnquiryRepository.prepareAndDispatchWhatsApp({
      source: summary.source,
      customerName: customerName.trim() || 'Website Visitor',
      customerArea: customerArea.trim(),
      selectedServices: summary.selectedServices,
      preferredDate: summary.preferredDate,
      summaryText: summary.detailsSummary,
      whatsappMessage: summary.whatsappMessage,
      eventConfig: activeMode === 'event' ? eventConfig : undefined,
      powerConfig: activeMode === 'power' ? powerConfig : undefined,
    })
    setDispatchedUrl(buildWhatsAppUrl(summary.whatsappMessage))
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(summary.whatsappMessage)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      id="smart-enquiry-generator"
      className="mt-8 rounded-3xl border border-[#F5B82E]/30 bg-[#08090D] p-5 sm:p-7"
    >
      <div className="flex flex-col gap-2 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Enquiry Generator
          </span>
          <h3 className="mt-1 text-xl font-bold text-white">
            Your Live Enquiry Summary
          </h3>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-[#F5B82E]/30 bg-[#12141A] px-3 py-1 text-xs font-medium text-[#F5B82E]">
          WhatsApp Target: {BUSINESS_INFO.whatsappDisplay}
        </span>
      </div>

      {/* Optional Name & Area */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="smart-customer-name"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
          >
            Your Name (Optional)
          </label>
          <input
            id="smart-customer-name"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Rajesh Patil"
            className="w-full rounded-xl border border-white/12 bg-[#12141A] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="smart-customer-area"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
          >
            Area / Venue Location (Optional)
          </label>
          <input
            id="smart-customer-area"
            type="text"
            value={customerArea}
            onChange={(e) => setCustomerArea(e.target.value)}
            placeholder="e.g. Kalyan West / Syndicate"
            className="w-full rounded-xl border border-white/12 bg-[#12141A] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
          />
        </div>
      </div>

      {/* Dynamic Summary & WhatsApp Preview */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-white/8 bg-[#12141A]/85 p-4 text-xs sm:text-sm lg:col-span-6">
          <div>
            <span className="text-[#B8BAC2]">Customer Requirement:</span>
            <p className="font-semibold text-white">{summary.requirementTitle}</p>
          </div>
          <div>
            <span className="text-[#B8BAC2]">Selected Service(s):</span>
            <p className="font-semibold text-[#F5B82E]">
              {summary.selectedServices.join(', ')}
            </p>
          </div>
          <div>
            <span className="text-[#B8BAC2]">Configuration Details:</span>
            <p className="text-white/90">{summary.detailsSummary}</p>
          </div>
          {summary.preferredDate && (
            <div>
              <span className="text-[#B8BAC2]">Preferred Date:</span>
              <p className="font-semibold text-white">{summary.preferredDate}</p>
            </div>
          )}
          {summary.additionalInfo && (
            <div>
              <span className="text-[#B8BAC2]">Additional Information:</span>
              <p className="text-white/90">{summary.additionalInfo}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#F5B82E]/20 bg-[#12141A]/85 p-4 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                Generated WhatsApp Message
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#08090D] px-2.5 py-1 text-[11px] font-medium text-[#B8BAC2] transition-colors hover:border-[#F5B82E]/50 hover:text-[#F5B82E] cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-[#F5B82E]" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="mt-2.5 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/8 bg-[#08090D] p-3 font-sans text-xs leading-relaxed text-[#B8BAC2]">
              {summary.whatsappMessage}
            </pre>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="md" onClick={handleSendWhatsApp}>
              <MessageCircle className="h-4 w-4" />
              Send Enquiry on WhatsApp ({BUSINESS_INFO.whatsappDisplay})
            </Button>
          </div>
        </div>
      </div>

      {dispatchedUrl && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5B82E]/40 bg-[#12141A] px-4 py-3 text-xs"
        >
          <div className="flex items-center gap-2 text-[#B8BAC2]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F5B82E]" />
            <span>
              WhatsApp message prepared for{' '}
              <strong className="text-white">{BUSINESS_INFO.whatsappDisplay}</strong>.
              Tap Send in WhatsApp to complete.
            </span>
          </div>
          <a
            href={dispatchedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#F5B82E] hover:underline"
          >
            Open WhatsApp Link
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  )
}
