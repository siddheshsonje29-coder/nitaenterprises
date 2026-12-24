import { lazy, Suspense } from 'react'
import { Calendar, Info, Lightbulb, MonitorPlay, Sparkles, Users, Volume2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type {
  AudienceRange,
  EventCategory,
  EventSetupConfig,
  LightingRequirement,
  ProjectorRequirement,
  SoundRequirement,
  VenueType,
} from '@/types/admin'

const EventSetup3D = lazy(() =>
  import('@/components/3d/EventSetup3D').then((mod) => ({ default: mod.EventSetup3D })),
)

const EVENT_TYPES: EventCategory[] = [
  'Wedding',
  'Birthday',
  'Corporate Event',
  'School / College Event',
  'Other Event',
]

const VENUE_TYPES: VenueType[] = ['Indoor', 'Outdoor']

const AUDIENCE_RANGES: AudienceRange[] = ['Up to 50', '50–150', '150–300', '300+']

const SOUND_OPTIONS: SoundRequirement[] = [
  'Not Required',
  'Speech & Microphones',
  'Music & Celebration Sound',
  'Full Event Sound Setup',
]

const PROJECTOR_OPTIONS: ProjectorRequirement[] = [
  'Not Required',
  'Projector + Standard Screen',
  'Projector + Large Screen',
]

const LIGHTING_OPTIONS: LightingRequirement[] = [
  'Not Required',
  'Basic Stage Wash',
  'Ambient + Stage Lighting',
]

interface EventSetupBuilderProps {
  config: EventSetupConfig
  onChange: (next: EventSetupConfig) => void
}

export function EventSetupBuilder({ config, onChange }: EventSetupBuilderProps) {
  const update = <K extends keyof EventSetupConfig>(
    key: K,
    value: EventSetupConfig[K],
  ) => {
    onChange({ ...config, [key]: value })
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Configuration Controls */}
      <div className="space-y-6 lg:col-span-7">
        {/* Event Type */}
        <div>
          <label className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
            <Sparkles className="h-3.5 w-3.5" />
            1. Select Event Type
          </label>
          <div className="flex flex-wrap gap-2">
            {EVENT_TYPES.map((type) => {
              const active = config.eventType === type
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => update('eventType', type)}
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm',
                    active
                      ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D] shadow-[0_6px_18px_-6px_rgba(245,184,46,0.5)]'
                      : 'border border-[#F5B82E]/20 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/50 hover:text-white',
                  )}
                >
                  {type}
                </button>
              )
            })}
          </div>

          {config.eventType === 'Other Event' && (
            <input
              type="text"
              value={config.customEventName}
              onChange={(e) => update('customEventName', e.target.value)}
              placeholder="Specify event type (e.g. Anniversary, Community Program)"
              className="mt-3 w-full rounded-xl border border-white/12 bg-[#08090D] px-4 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
            />
          )}
        </div>

        {/* Venue & Audience */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
              2. Venue Setting
            </label>
            <div className="grid grid-cols-2 gap-2">
              {VENUE_TYPES.map((venue) => {
                const active = config.venueType === venue
                return (
                  <button
                    key={venue}
                    type="button"
                    onClick={() => update('venueType', venue)}
                    className={cn(
                      'rounded-xl py-2.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm',
                      active
                        ? 'border border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                        : 'border border-white/10 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/40 hover:text-white',
                    )}
                  >
                    {venue}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
              <Users className="h-3.5 w-3.5" />
              3. Expected Audience
            </label>
            <div className="grid grid-cols-2 gap-2">
              {AUDIENCE_RANGES.map((range) => {
                const active = config.audienceRange === range
                return (
                  <button
                    key={range}
                    type="button"
                    onClick={() => update('audienceRange', range)}
                    className={cn(
                      'rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer',
                      active
                        ? 'border border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                        : 'border border-white/10 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/40 hover:text-white',
                    )}
                  >
                    {range}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Equipment Requirements */}
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Sound */}
          <div>
            <label
              htmlFor="event-sound-select"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#F5B82E]" />
              Sound System
            </label>
            <select
              id="event-sound-select"
              value={config.soundRequirement}
              onChange={(e) =>
                update('soundRequirement', e.target.value as SoundRequirement)
              }
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
            >
              {SOUND_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Projector */}
          <div>
            <label
              htmlFor="event-projector-select"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              <MonitorPlay className="h-3.5 w-3.5 text-[#F5B82E]" />
              Projector &amp; Screen
            </label>
            <select
              id="event-projector-select"
              value={config.projectorRequirement}
              onChange={(e) =>
                update('projectorRequirement', e.target.value as ProjectorRequirement)
              }
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
            >
              {PROJECTOR_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Lighting */}
          <div>
            <label
              htmlFor="event-lighting-select"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#F5B82E]" />
              Stage Lighting
            </label>
            <select
              id="event-lighting-select"
              value={config.lightingRequirement}
              onChange={(e) =>
                update('lightingRequirement', e.target.value as LightingRequirement)
              }
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
            >
              {LIGHTING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date & Additional Notes */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="event-date-input"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#F5B82E]" />
              Event Date
            </label>
            <input
              id="event-date-input"
              type="date"
              value={config.eventDate}
              onChange={(e) => update('eventDate', e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="event-notes-input"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              Additional Requirements
            </label>
            <input
              id="event-notes-input"
              type="text"
              value={config.additionalNotes}
              onChange={(e) => update('additionalNotes', e.target.value)}
              placeholder="e.g. Extra mics, timing, venue area"
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3D Arrangement Preview */}
      <div className="flex flex-col justify-between rounded-3xl border border-[#F5B82E]/25 bg-[#08090D] p-4 sm:p-5 lg:col-span-5">
        <div>
          <div className="mb-2 flex items-center justify-between px-1 text-xs">
            <span className="font-semibold text-[#F5B82E]">
              3D Equipment Arrangement Preview
            </span>
            <span className="text-[#B8BAC2]">
              {config.venueType} • {config.audienceRange}
            </span>
          </div>

          <Suspense
            fallback={
              <div className="flex h-[300px] items-center justify-center sm:h-[360px] text-xs text-[#B8BAC2]">
                Loading 3D Stage Preview...
              </div>
            }
          >
            <EventSetup3D config={config} />
          </Suspense>
        </div>

        {/* Active Setup Pills + Honest Disclaimer */}
        <div className="mt-3 space-y-3 border-t border-white/8 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {config.soundRequirement !== 'Not Required' && (
              <span className="rounded-lg border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-2.5 py-1 text-[11px] font-medium text-[#F5B82E]">
                {config.soundRequirement}
              </span>
            )}
            {config.projectorRequirement !== 'Not Required' && (
              <span className="rounded-lg border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-2.5 py-1 text-[11px] font-medium text-[#F5B82E]">
                {config.projectorRequirement}
              </span>
            )}
            {config.lightingRequirement !== 'Not Required' && (
              <span className="rounded-lg border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-2.5 py-1 text-[11px] font-medium text-[#F5B82E]">
                {config.lightingRequirement}
              </span>
            )}
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#B8BAC2]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5B82E]" />
            <span>
              Illustrative arrangement preview only. Equipment availability and
              final setup details are confirmed directly by Nita Enterprises.
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}
