import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, Search, UserPlus } from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Button } from '@/components/ui/Button'
import {
  createCustomer,
  fetchCustomers,
  updateCustomer,
  type CustomerRecord,
} from '@/services/billingApi'

export function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [billingAddress, setBillingAddress] = useState('')
  const [serviceLocation, setServiceLocation] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  )

  const loadCustomers = useCallback(() => {
    setLoading(true)
    fetchCustomers(search)
      .then((res) => setCustomers(res.customers))
      .catch((err) =>
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Failed to load customers.',
        }),
      )
      .finally(() => setLoading(false))
  }, [search])

  useEffect(() => {
    const t = window.setTimeout(loadCustomers, 150)
    return () => window.clearTimeout(t)
  }, [loadCustomers])

  function startEdit(c: CustomerRecord) {
    setEditingId(c.customerId)
    setName(c.name)
    setMobile(c.mobile)
    setEmail(c.email)
    setBillingAddress(c.billingAddress)
    setServiceLocation(c.serviceLocation)
    setFeedback(null)
  }

  function resetForm() {
    setEditingId(null)
    setName('')
    setMobile('')
    setEmail('')
    setBillingAddress('')
    setServiceLocation('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateCustomer(editingId, {
          name,
          mobile,
          email,
          billingAddress,
          serviceLocation,
        })
        setFeedback({ type: 'ok', text: 'Customer updated.' })
      } else {
        await createCustomer({
          name,
          mobile,
          email,
          billingAddress,
          serviceLocation,
        })
        setFeedback({ type: 'ok', text: 'Customer saved.' })
      }
      resetForm()
      loadCustomers()
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save customer.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Customers</h1>
        <p className="mt-1 text-sm text-[#B8BAC2]">
          Manage billing customers and quickly reuse details when creating bills.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Add / Edit Customer Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 lg:col-span-4 h-fit"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#F5B82E]">
            <UserPlus className="h-4 w-4" />
            {editingId ? `Edit Customer (${editingId})` : 'Add New Customer'}
          </div>

          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Customer Name *"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
          />
          <input
            type="tel"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit Mobile Number *"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (Optional)"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
          />
          <textarea
            rows={2}
            required
            value={billingAddress}
            onChange={(e) => setBillingAddress(e.target.value)}
            placeholder="Billing Address *"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
          />
          <input
            type="text"
            value={serviceLocation}
            onChange={(e) => setServiceLocation(e.target.value)}
            placeholder="Service Location (Optional)"
            className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
          />

          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={saving} className="flex-1">
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : editingId ? 'Update' : 'Save Customer'}
            </Button>
            {editingId && (
              <Button type="button" variant="outlineGold" onClick={resetForm}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        {/* Customer List */}
        <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5 lg:col-span-8">
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#B8BAC2]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name, mobile, ID..."
              className="w-full rounded-xl border border-white/12 bg-[#08090D] py-2.5 pl-9 pr-3 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#B8BAC2]">
              <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
              Loading customers...
            </div>
          ) : customers.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#B8BAC2]">
              No customers saved yet. Customers added directly or via bills appear here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[#F5B82E]">
                    <th className="py-3 pr-3">ID</th>
                    <th className="py-3 pr-3">Name</th>
                    <th className="py-3 pr-3">Mobile</th>
                    <th className="py-3 pr-3">Billing Address</th>
                    <th className="py-3 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {customers.map((c) => (
                    <tr key={c.customerId} className="hover:bg-white/3">
                      <td className="py-3 pr-3 font-semibold text-[#F5B82E] whitespace-nowrap">
                        {c.customerId}
                      </td>
                      <td className="py-3 pr-3 font-medium text-white">
                        {c.name}
                      </td>
                      <td className="py-3 pr-3 text-[#B8BAC2]">{c.mobile}</td>
                      <td className="py-3 pr-3 text-[#B8BAC2]">{c.billingAddress}</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="rounded-lg border border-[#F5B82E]/35 bg-[#08090D] px-3 py-1 text-xs font-semibold text-[#F5B82E] hover:bg-[#F5B82E] hover:text-[#08090D] cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
