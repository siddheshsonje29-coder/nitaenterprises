import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, BatteryCharging, Compass, MessageSquareText, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EventSetupConfig, PowerBackupConfig } from '@/types/admin'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { EventSetupBuilder } from '@/components/smart-experience/EventSetupBuilder'
import { PowerBackupAssistant } from '@/components/smart-experience/PowerBackupAssistant'
import { SmartEnquiryGenerator } from '@/components/smart-experience/SmartEnquiryGenerator'

const INITIAL_EVENT_CONFIG: EventSetupConfig = {
  eventType: 'Wedding',
  customEventName: '',
  venueType: 'Indoor',
  audienceRange: '150–300',
  soundRequirement: 'Full Event Sound Setup',
  projectorRequirement: 'Projector + Large Screen',
  lightingRequirement: 'Ambient + Stage Lighting',
  eventDate: '',
  additionalNotes: '',
}

const INITIAL_POWER_CONFIG: PowerBackupConfig = {
  propertyType: 'Home',
  appliances: ['LED Lights', 'Ceiling Fans', 'Wi-Fi Router & Modem'],
  usageDuration: '2–4 Hours',
  existingSetup: 'None (Need New Setup)',
  preferredDate: '',
  additionalNotes: '',
}

export function NitaSmartExperience() {
  const [activeTab, setActiveTab] = useState<'event' | 'power'>('event')
  const [eventConfig, setEventConfig] = useState<EventSetupConfig>(INITIAL_EVENT_CONFIG)
  const [powerConfig, setPowerConfig] = useState<PowerBackupConfig>(INITIAL_POWER_CONFIG)

  const focusBuilder = (tab: 'event' | 'power') => {
    setActiveTab(tab)
    document.getElementById('smart-experience-workspace')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  return (
    <section
      id="smart-experience"
      className="relative overflow-hidden border-y border-[#F5B82E]/18 bg-gradient-to-b from-[#0B0D12] via-[#12141A] to-[#0B0D12] py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,184,46,0.1),transparent_55%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Nita Smart Experience"
          title="Plan Your Setup. Generate Your Enquiry."
          subtitle="Interactively configure your event audio-visual setup or home/shop power backup needs, preview your arrangement in 3D, and send a complete WhatsApp enquiry in one tap."
        />

        {/* D. Customer Conversion Prominent CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.4 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={() => focusBuilder('event')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-5 py-3 text-sm font-semibold text-[#08090D] shadow-[0_8px_24px_-6px_rgba(245,184,46,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Build Your Event Setup
          </button>

          <button
            type="button"
            onClick={() => focusBuilder('power')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#F5B82E]/45 bg-[#08090D] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E] cursor-pointer"
          >
            <BatteryCharging className="h-4 w-4 text-[#F5B82E]" />
            Find Your Power Solution
          </button>

          <a
            href="#services"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#08090D]/80 px-5 py-3 text-sm font-semibold text-[#B8BAC2] transition-colors hover:border-[#F5B82E]/50 hover:text-white"
          >
            <Compass className="h-4 w-4 text-[#F5B82E]" />
            Explore Our Services
          </a>

          <a
            href="#smart-enquiry-generator"
            className="inline-flex items-center gap-2 rounded-xl border border-[#B87932]/50 bg-[#B87932]/15 px-5 py-3 text-sm font-semibold text-[#F5B82E] transition-colors hover:bg-[#B87932]/25"
          >
            <MessageSquareText className="h-4 w-4" />
            Get a Free Enquiry
            <ArrowRight className="h-4 w-4" />
          </a>
        </motion.div>

        {/* Interactive Smart Workspace */}
        <div
          id="smart-experience-workspace"
          className="mt-10 rounded-3xl border border-[#F5B82E]/25 bg-[#12141A]/95 p-5 sm:p-8 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]"
        >
          {/* Mode Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Nita Smart Experience tools"
            className="mb-8 inline-flex w-full flex-col gap-2 rounded-2xl border border-white/10 bg-[#08090D] p-1.5 sm:w-auto sm:flex-row"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'event'}
              onClick={() => setActiveTab('event')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all cursor-pointer',
                activeTab === 'event'
                  ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D]'
                  : 'text-[#B8BAC2] hover:text-white',
              )}
            >
              <Sparkles className="h-4 w-4" />
              A. Event Setup Builder
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'power'}
              onClick={() => setActiveTab('power')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all cursor-pointer',
                activeTab === 'power'
                  ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D]'
                  : 'text-[#B8BAC2] hover:text-white',
              )}
            >
              <BatteryCharging className="h-4 w-4" />
              B. Power Backup Assistant
            </button>
          </div>

          {activeTab === 'event' ? (
            <EventSetupBuilder config={eventConfig} onChange={setEventConfig} />
          ) : (
            <PowerBackupAssistant config={powerConfig} onChange={setPowerConfig} />
          )}

          {/* C. Smart Enquiry Generator */}
          <SmartEnquiryGenerator
            activeMode={activeTab}
            eventConfig={eventConfig}
            powerConfig={powerConfig}
          />
        </div>
      </div>
    </section>
  )
}
