import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Button } from '@/components/ui/Button'
import {
  createCatalogueItem,
  deleteCatalogueItem,
  fetchBusinessSettings,
  fetchCatalogue,
  updateBusinessSettings,
  type ItemUnit,
  type ProductServiceRecord,
} from '@/services/billingApi'

const UNITS: ItemUnit[] = ['Piece', 'Hour', 'Day', 'Set', 'Job', 'Other']

export function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [businessName, setBusinessName] = useState('')
  const [businessSubtitle, setBusinessSubtitle] = useState('')
  const [owner, setOwner] = useState('')
  const [phonesText, setPhonesText] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [defaultTaxLabel, setDefaultTaxLabel] = useState('')
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(0)
  const [defaultTerms, setDefaultTerms] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null)

  const [catalogue, setCatalogue] = useState<ProductServiceRecord[]>([])
  const [newItemName, setNewItemName] = useState('')
  const [newItemDesc, setNewItemDesc] = useState('')
  const [newItemUnit, setNewItemUnit] = useState<ItemUnit>('Piece')
  const [newItemRate, setNewItemRate] = useState('')
  const [addingItem, setAddingItem] = useState(false)

  useEffect(() => {
    Promise.all([fetchBusinessSettings(), fetchCatalogue()])
      .then(([s, c]) => {
        setBusinessName(s.settings.businessName)
        setBusinessSubtitle(s.settings.businessSubtitle)
        setOwner(s.settings.owner)
        setPhonesText(s.settings.phones.join(', '))
        setEmail(s.settings.email)
        setAddress(s.settings.address)
        setDefaultTaxLabel(s.settings.defaultTaxLabel)
        setDefaultTaxPercent(s.settings.defaultTaxPercent)
        setDefaultTerms(s.settings.defaultTerms)
        setCatalogue(c.items)
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    setSavingSettings(true)
    setSettingsMsg(null)
    try {
      const phones = phonesText
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
      await updateBusinessSettings({
        businessName,
        businessSubtitle,
        owner,
        phones,
        email,
        address,
        defaultTaxLabel,
        defaultTaxPercent,
        defaultTerms,
      })
      setSettingsMsg('Business & billing settings saved.')
    } catch (err) {
      setSettingsMsg(
        err instanceof Error ? err.message : 'Unable to update settings.',
      )
    } finally {
      setSavingSettings(false)
    }
  }

  async function handleAddItem(e: FormEvent) {
    e.preventDefault()
    if (!newItemName.trim()) return
    setAddingItem(true)
    try {
      const res = await createCatalogueItem({
        itemName: newItemName,
        description: newItemDesc,
        defaultUnit: newItemUnit,
        optionalDefaultRate: newItemRate === '' ? null : Number(newItemRate),
      })
      setCatalogue((prev) => [...prev, res.item])
      setNewItemName('')
      setNewItemDesc('')
      setNewItemRate('')
    } finally {
      setAddingItem(false)
    }
  }

  async function handleDeleteItem(id: string) {
    await deleteCatalogueItem(id)
    setCatalogue((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Business &amp; Billing Settings
        </h1>
        <p className="mt-1 text-sm text-[#B8BAC2]">
          Configure business details shown on bills and manage your reusable item catalogue.
        </p>
      </div>

      {loading ? (
        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Loading settings...
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Business Settings Form */}
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 lg:col-span-6"
          >
            <h2 className="text-base font-bold text-[#F5B82E]">
              Business &amp; Tax Configuration
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business Name" value={businessName} onChange={setBusinessName} />
              <Field label="Subtitle" value={businessSubtitle} onChange={setBusinessSubtitle} />
              <Field label="Owner Name" value={owner} onChange={setOwner} />
              <Field label="Phones (comma-separated)" value={phonesText} onChange={setPhonesText} />
              <Field label="Email" value={email} onChange={setEmail} />
              <Field label="Tax Label (Optional)" value={defaultTaxLabel} onChange={setDefaultTaxLabel} placeholder="Leave blank if no tax" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                  Default Tax % (0 = None)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={defaultTaxPercent}
                  onChange={(e) => setDefaultTaxPercent(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                Business Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                Default Bill Terms (Optional)
              </label>
              <textarea
                rows={2}
                value={defaultTerms}
                onChange={(e) => setDefaultTerms(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
              />
            </div>

            {settingsMsg && (
              <p className="text-xs font-medium text-[#F5B82E]">{settingsMsg}</p>
            )}

            <Button type="submit" disabled={savingSettings}>
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving...' : 'Save Business Settings'}
            </Button>
          </form>

          {/* Reusable Item Catalogue */}
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 lg:col-span-6">
            <h2 className="text-base font-bold text-[#F5B82E]">
              Reusable Item / Service Catalogue
            </h2>
            <p className="mt-1 text-xs text-[#B8BAC2]">
              Quick-pick items during bill creation. Default rate is optional.
            </p>

            <form onSubmit={handleAddItem} className="mt-4 grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                required
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Item / Service Name *"
                className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:col-span-5"
              />
              <select
                value={newItemUnit}
                onChange={(e) => setNewItemUnit(e.target.value as ItemUnit)}
                className="rounded-xl border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:col-span-3"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step="any"
                value={newItemRate}
                onChange={(e) => setNewItemRate(e.target.value)}
                placeholder="Rate (opt)"
                className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:col-span-2"
              />
              <Button
                type="submit"
                size="sm"
                disabled={addingItem}
                className="sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
              <input
                type="text"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                placeholder="Optional description"
                className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:col-span-12"
              />
            </form>

            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
              {catalogue.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#08090D] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {item.itemName}{' '}
                      <span className="text-[#F5B82E]">({item.defaultUnit})</span>
                    </p>
                    {item.description && (
                      <p className="text-[#B8BAC2]">{item.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {item.optionalDefaultRate !== null && (
                      <span className="font-semibold text-white">
                        ₹{item.optionalDefaultRate}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      aria-label={`Delete ${item.itemName}`}
                      className="text-[#B8BAC2] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
      />
    </div>
  )
}
