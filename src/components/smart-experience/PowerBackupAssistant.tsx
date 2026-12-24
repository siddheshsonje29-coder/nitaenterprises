import { BatteryCharging, Building2, Calendar, Check, Clock, Home, Info, ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import type {
  BackupDuration,
  ExistingSetupOption,
  PowerBackupConfig,
  PropertyType,
} from '@/types/admin'

const PROPERTY_TYPES: { value: PropertyType; label: string; icon: typeof Home }[] = [
  { value: 'Home', label: 'Home', icon: Home },
  { value: 'Shop', label: 'Shop', icon: Building2 },
]

const APPLIANCE_OPTIONS = [
  'LED Lights',
  'Ceiling Fans',
  'Wi-Fi Router & Modem',
  'TV / Entertainment',
  'Laptop / Desktop / Billing POS',
  'Shop Display & Counter Lights',
  'Mobile Charging Points',
]

const DURATION_OPTIONS: BackupDuration[] = [
  '1–2 Hours',
  '2–4 Hours',
  '4–6 Hours',
  '6+ Hours',
]

const EXISTING_SETUP_OPTIONS: ExistingSetupOption[] = [
  'None (Need New Setup)',
  'Have Inverter (Need Battery / Servicing)',
  'Have Battery (Need Inverter)',
  'Have Both (Need Servicing / Checkup)',
]

interface PowerBackupAssistantProps {
  config: PowerBackupConfig
  onChange: (next: PowerBackupConfig) => void
}

function getIndicativeSummary(config: PowerBackupConfig) {
  const applianceCount = config.appliances.length

  let backupProfile = 'Essential Light Backup'
  if (
    applianceCount >= 5 ||
    config.usageDuration === '4–6 Hours' ||
    config.usageDuration === '6+ Hours'
  ) {
    backupProfile = 'Extended Multi-Appliance Backup'
  } else if (applianceCount >= 3 || config.usageDuration === '2–4 Hours') {
    backupProfile = 'Balanced Daily Backup'
  }

  let recommendedService = 'New Battery & Inverter Installation'
  if (config.existingSetup === 'Have Both (Need Servicing / Checkup)') {
    recommendedService = 'Battery Servicing & System Checkup'
  } else if (config.existingSetup === 'Have Inverter (Need Battery / Servicing)') {
    recommendedService = 'Battery Servicing or New Battery Pairing'
  } else if (config.existingSetup === 'Have Battery (Need Inverter)') {
    recommendedService = 'Inverter Installation & Wiring Check'
  }

  return { backupProfile, recommendedService }
}

export function PowerBackupAssistant({
  config,
  onChange,
}: PowerBackupAssistantProps) {
  const update = <K extends keyof PowerBackupConfig>(
    key: K,
    value: PowerBackupConfig[K],
  ) => {
    onChange({ ...config, [key]: value })
  }

  const toggleAppliance = (appliance: string) => {
    const exists = config.appliances.includes(appliance)
    const next = exists
      ? config.appliances.filter((a) => a !== appliance)
      : [...config.appliances, appliance]
    update('appliances', next)
  }

  const { backupProfile, recommendedService } = getIndicativeSummary(config)

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left Interactive Controls */}
      <div className="space-y-6 lg:col-span-7">
        {/* Property Type */}
        <div>
          <label className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
            1. Select Property Type
          </label>
          <div className="grid grid-cols-2 gap-3">
            {PROPERTY_TYPES.map((item) => {
              const Icon = item.icon
              const active = config.propertyType === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => update('propertyType', item.value)}
                  className={cn(
                    'flex items-center justify-center gap-2.5 rounded-xl py-3 text-sm font-semibold transition-all cursor-pointer',
                    active
                      ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D] shadow-[0_6px_18px_-6px_rgba(245,184,46,0.5)]'
                      : 'border border-[#F5B82E]/20 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/50 hover:text-white',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Appliances */}
        <div>
          <label className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
            2. Appliances You Want to Power
          </label>
          <div className="flex flex-wrap gap-2">
            {APPLIANCE_OPTIONS.map((item) => {
              const selected = config.appliances.includes(item)
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAppliance(item)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all cursor-pointer sm:text-sm',
                    selected
                      ? 'border border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                      : 'border border-white/10 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/40 hover:text-white',
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  {item}
                </button>
              )
            })}
          </div>
        </div>

        {/* Approximate Usage Duration */}
        <div>
          <label className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
            <Clock className="h-3.5 w-3.5" />
            3. Approximate Usage Duration
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DURATION_OPTIONS.map((dur) => {
              const active = config.usageDuration === dur
              return (
                <button
                  key={dur}
                  type="button"
                  onClick={() => update('usageDuration', dur)}
                  className={cn(
                    'rounded-xl py-2.5 text-xs font-semibold transition-all cursor-pointer',
                    active
                      ? 'border border-[#F5B82E] bg-[#F5B82E]/15 text-[#F5B82E]'
                      : 'border border-white/10 bg-[#08090D] text-[#B8BAC2] hover:border-[#F5B82E]/40 hover:text-white',
                  )}
                >
                  {dur}
                </button>
              )
            })}
          </div>
        </div>

        {/* Existing Setup (Optional) & Date */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="existing-setup-select"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              4. Existing Battery or Inverter (Optional)
            </label>
            <select
              id="existing-setup-select"
              value={config.existingSetup}
              onChange={(e) =>
                update('existingSetup', e.target.value as ExistingSetupOption)
              }
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
            >
              {EXISTING_SETUP_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="power-date-input"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#F5B82E]" />
              Preferred Date (Optional)
            </label>
            <input
              id="power-date-input"
              type="date"
              value={config.preferredDate}
              onChange={(e) => update('preferredDate', e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="power-notes-input"
            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
          >
            Additional Notes
          </label>
          <input
            id="power-notes-input"
            type="text"
            value={config.additionalNotes}
            onChange={(e) => update('additionalNotes', e.target.value)}
            placeholder="e.g. Specific rooms, existing wiring notes, or shop timings"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
          />
        </div>
      </div>

      {/* Right Indicative Requirement Summary */}
      <div className="flex flex-col justify-between rounded-3xl border border-[#F5B82E]/25 bg-[#08090D] p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5B82E]/12 text-[#F5B82E]">
              <BatteryCharging className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
                Indicative Summary
              </span>
              <h4 className="text-base font-bold text-white">
                {backupProfile}
              </h4>
            </div>
          </div>

          <div className="mt-5 space-y-3 rounded-2xl border border-white/8 bg-[#12141A]/80 p-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#B8BAC2]">Property Type:</span>
              <span className="font-semibold text-white">{config.propertyType}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#B8BAC2]">Backup Duration:</span>
              <span className="font-semibold text-white">{config.usageDuration}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#B8BAC2]">Existing Equipment:</span>
              <span className="text-right font-semibold text-white">
                {config.existingSetup}
              </span>
            </div>
            <div className="border-t border-white/8 pt-3">
              <span className="block text-[#B8BAC2]">Suggested Service Path:</span>
              <span className="mt-1 block font-semibold text-[#F5B82E]">
                {recommendedService}
              </span>
            </div>
          </div>

          {/* Selected Appliances List */}
          <div className="mt-4">
            <p className="text-xs font-medium text-[#B8BAC2]">
              Selected Appliances ({config.appliances.length}):
            </p>
            {config.appliances.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {config.appliances.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-[#F5B82E]/25 bg-[#12141A] px-2.5 py-1 text-[11px] text-white"
                  >
                    {item}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-xs text-amber-400">
                Select at least one appliance to include in your backup summary.
              </p>
            )}
          </div>
        </div>

        {/* Professional Confirmation Notice */}
        <div className="mt-6 space-y-2.5 rounded-2xl border border-[#F5B82E]/25 bg-[#F5B82E]/6 p-4">
          <div className="flex items-start gap-2 text-xs leading-relaxed text-[#B8BAC2]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B82E]" />
            <span>
              <strong className="text-white">Professional Confirmation Recommended:</strong>{' '}
              This is an indicative guide only. Please confirm exact load,
              wiring compatibility, and inverter/battery sizing with Nita
              Enterprises before installation.
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#B8BAC2]/85">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#F5B82E]" />
            <span>Use the Smart Enquiry Generator below to send this summary on WhatsApp.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
