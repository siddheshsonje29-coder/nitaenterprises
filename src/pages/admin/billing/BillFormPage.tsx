import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  Loader2,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react'
import { BUSINESS_INFO } from '@/data/business'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { CashMemoPreview } from '@/components/billing/CashMemoPreview'
import { Button } from '@/components/ui/Button'
import {
  createBill,
  fetchBillDetail,
  fetchBusinessSettings,
  fetchCatalogue,
  fetchCustomers,
  updateBill,
  type BillLineItem,
  type BillPaymentStatus,
  type BusinessSettingsRecord,
  type CustomerRecord,
  type ItemUnit,
  type PaymentMethod,
  type ProductServiceRecord,
} from '@/services/billingApi'
import { formatINR } from '@/services/quotationApi'

const UNITS: ItemUnit[] = ['Piece', 'Hour', 'Day', 'Set', 'Job', 'Other']
const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer', 'Other']

const FALLBACK_SETTINGS: BusinessSettingsRecord = {
  key: 'default',
  businessName: BUSINESS_INFO.businessName,
  businessSubtitle: BUSINESS_INFO.brandSubtitle,
  owner: BUSINESS_INFO.owner,
  phones: BUSINESS_INFO.phones.map((p) => p.display),
  email: BUSINESS_INFO.email,
  address: BUSINESS_INFO.fullAddress,
  defaultTerms: '',
  defaultTaxLabel: '',
  defaultTaxPercent: 0,
  updatedAt: '',
}

export function BillFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEditMode = Boolean(id)
  const billNumberParam = decodeURIComponent(id || '')
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [settings, setSettings] = useState<BusinessSettingsRecord>(FALLBACK_SETTINGS)
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [catalogue, setCatalogue] = useState<ProductServiceRecord[]>([])

  // Customer info
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [billingAddress, setBillingAddress] = useState('')
  const [serviceLocation, setServiceLocation] = useState('')

  // Bill meta
  const [billDate, setBillDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [dueDate, setDueDate] = useState('')
  const [orderReference, setOrderReference] = useState('')
  const [notes, setNotes] = useState('')
  const [terms, setTerms] = useState('')

  // Items & Charges
  const [items, setItems] = useState<BillLineItem[]>([
    {
      itemName: '',
      description: '',
      quantity: 1,
      unit: 'Piece',
      rate: 0,
      amount: 0,
    },
  ])
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed')
  const [discountValue, setDiscountValue] = useState(0)
  const [taxLabel, setTaxLabel] = useState('')
  const [taxPercent, setTaxPercent] = useState(0)
  const [transportationCharges, setTransportationCharges] = useState(0)
  const [additionalCharges, setAdditionalCharges] = useState(0)

  // Initial Payment (only on create)
  const [recordInitialPayment, setRecordInitialPayment] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [paymentDate, setPaymentDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [transactionReference, setTransactionReference] = useState('')

  const [existingAmountPaid, setExistingAmountPaid] = useState(0)
  const [showMobilePreview, setShowMobilePreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const loads: Promise<unknown>[] = [
      fetchBusinessSettings(),
      fetchCustomers(),
      fetchCatalogue(),
    ]
    if (isEditMode && billNumberParam) {
      loads.push(fetchBillDetail(billNumberParam))
    }

    Promise.all(loads)
      .then((results) => {
        const sRes = results[0] as { settings: BusinessSettingsRecord }
        const cRes = results[1] as { customers: CustomerRecord[] }
        const catRes = results[2] as { items: ProductServiceRecord[] }

        setSettings(sRes.settings)
        setCustomers(cRes.customers)
        setCatalogue(catRes.items)

        if (isEditMode && results[3]) {
          const bRes = results[3] as Awaited<ReturnType<typeof fetchBillDetail>>
          const b = bRes.bill
          if (b.status !== 'draft') {
            navigate(`/admin/billing/${encodeURIComponent(b.billNumber)}`, {
              replace: true,
            })
            return
          }
          setSelectedCustomerId(b.customerId)
          setCustomerName(b.customerDetailsSnapshot.name)
          setCustomerMobile(b.customerDetailsSnapshot.mobile)
          setCustomerEmail(b.customerDetailsSnapshot.email)
          setBillingAddress(b.customerDetailsSnapshot.billingAddress)
          setServiceLocation(b.customerDetailsSnapshot.serviceLocation)
          setBillDate(b.billDate)
          setDueDate(b.dueDate)
          setOrderReference(b.orderReference)
          setItems(b.items)
          setDiscountType(b.discountType)
          setDiscountValue(b.discountValue)
          setTaxLabel(b.taxDetails.taxLabel)
          setTaxPercent(b.taxDetails.taxPercent)
          setTransportationCharges(b.transportationCharges)
          setAdditionalCharges(b.additionalCharges)
          setNotes(b.notes)
          setTerms(b.terms)
          setExistingAmountPaid(b.amountPaid)
        } else {
          setTaxLabel(sRes.settings.defaultTaxLabel)
          setTaxPercent(sRes.settings.defaultTaxPercent)
          setTerms(sRes.settings.defaultTerms)
        }
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load billing form.',
        )
      })
      .finally(() => setLoading(false))
  }, [isEditMode, billNumberParam, navigate])

  const calc = useMemo(() => {
    const subtotal =
      Math.round(
        items.reduce(
          (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.rate) || 0),
          0,
        ) * 100,
      ) / 100
    const rawDisc = Math.max(0, Number(discountValue) || 0)
    const discountAmount = Math.min(
      subtotal,
      discountType === 'percent'
        ? Math.round(((subtotal * Math.min(100, rawDisc)) / 100) * 100) / 100
        : Math.round(rawDisc * 100) / 100,
    )
    const taxableBase = Math.max(0, subtotal - discountAmount)
    const taxAmount =
      taxPercent > 0
        ? Math.round(((taxableBase * taxPercent) / 100) * 100) / 100
        : 0
    const grandTotal =
      Math.round(
        (taxableBase +
          taxAmount +
          Math.max(0, Number(transportationCharges) || 0) +
          Math.max(0, Number(additionalCharges) || 0)) *
          100,
      ) / 100

    const paid = isEditMode
      ? existingAmountPaid
      : recordInitialPayment
        ? Math.max(0, Number(paymentAmount) || 0)
        : 0
    const balanceDue = Math.round(Math.max(0, grandTotal - paid) * 100) / 100
    const paymentStatus: BillPaymentStatus =
      paid <= 0 ? 'unpaid' : balanceDue <= 0 ? 'paid' : 'partially_paid'

    return {
      subtotal,
      discountAmount,
      taxAmount,
      grandTotal,
      paid,
      balanceDue,
      paymentStatus,
    }
  }, [
    items,
    discountType,
    discountValue,
    taxPercent,
    transportationCharges,
    additionalCharges,
    isEditMode,
    existingAmountPaid,
    recordInitialPayment,
    paymentAmount,
  ])

  function handleSelectExistingCustomer(custId: string) {
    setSelectedCustomerId(custId)
    const found = customers.find((c) => c.customerId === custId)
    if (!found) return
    setCustomerName(found.name)
    setCustomerMobile(found.mobile)
    setCustomerEmail(found.email)
    setBillingAddress(found.billingAddress)
    setServiceLocation(found.serviceLocation)
  }

  function updateLineItem(
    idx: number,
    patch: Partial<BillLineItem>,
  ) {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item
        const merged = { ...item, ...patch }
        const qty = Math.max(0, Number(merged.quantity) || 0)
        const rate = Math.max(0, Number(merged.rate) || 0)
        return {
          ...merged,
          amount: Math.round(qty * rate * 100) / 100,
        }
      }),
    )
  }

  function applyCatalogueToRow(idx: number, catalogueId: string) {
    const found = catalogue.find((c) => c.id === catalogueId)
    if (!found) return
    updateLineItem(idx, {
      itemName: found.itemName,
      description: found.description,
      unit: found.defaultUnit,
      rate: found.optionalDefaultRate ?? items[idx].rate,
    })
  }

  function addItemRow() {
    setItems((prev) => [
      ...prev,
      {
        itemName: '',
        description: '',
        quantity: 1,
        unit: 'Piece',
        rate: 0,
        amount: 0,
      },
    ])
  }

  function removeItemRow(idx: number) {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleSave(targetStatus: 'draft' | 'finalized') {
    setSaving(true)
    setErrorMsg(null)
    try {
      const payload = {
        customerId: selectedCustomerId || undefined,
        customerDetails: {
          name: customerName,
          mobile: customerMobile,
          email: customerEmail,
          billingAddress,
          serviceLocation,
        },
        billDate,
        dueDate,
        orderReference,
        items,
        discountType,
        discountValue,
        taxLabel,
        taxPercent,
        transportationCharges,
        additionalCharges,
        notes,
        terms,
        status: targetStatus,
        initialPayment:
          !isEditMode && recordInitialPayment && paymentAmount > 0
            ? {
                amount: paymentAmount,
                paymentMethod,
                paymentDate,
                transactionReference,
              }
            : null,
      }

      const res = isEditMode
        ? await updateBill(billNumberParam, payload)
        : await createBill(payload)

      navigate(`/admin/billing/${encodeURIComponent(res.bill.billNumber)}`)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save bill.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Loading bill builder...
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <Link
            to="/admin/billing"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8BAC2] hover:text-[#F5B82E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Billing Dashboard
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
            {isEditMode ? `Edit Draft Bill (${billNumberParam})` : 'Create New Bill'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outlineGold"
            size="sm"
            onClick={() => setShowMobilePreview((v) => !v)}
            className="xl:hidden"
          >
            <Eye className="h-4 w-4" />
            {showMobilePreview ? 'Hide Preview' : 'Preview Bill'}
          </Button>
          <Button
            type="button"
            variant="outlineGold"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print Preview
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm print:hidden"
        >
          {errorMsg}
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        {/* Left Bill Form */}
        <div className="space-y-6 xl:col-span-7 print:hidden">
          {/* A. Business Info Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A] p-4 text-xs">
            <div>
              <span className="font-bold text-[#F5B82E]">
                {settings.businessName} – {settings.businessSubtitle}
              </span>
              <p className="text-[#B8BAC2]">
                Owner: {settings.owner} • Ph: {settings.phones.join(' / ')}
              </p>
            </div>
            <Link
              to="/admin/settings"
              className="text-xs font-semibold text-[#F5B82E] hover:underline"
            >
              Edit in Settings →
            </Link>
          </div>

          {/* B. Customer Information */}
          <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
                Customer Information
              </h2>
              {customers.length > 0 && (
                <select
                  aria-label="Select existing customer"
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                  className="rounded-xl border border-[#F5B82E]/30 bg-[#08090D] px-3 py-1.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none"
                >
                  <option value="">Select Existing Customer...</option>
                  {customers.map((c) => (
                    <option key={c.customerId} value={c.customerId}>
                      {c.name} ({c.mobile})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <InputField
                label="Customer Name *"
                value={customerName}
                onChange={setCustomerName}
                placeholder="Customer or organization name"
              />
              <InputField
                label="Mobile Number *"
                type="tel"
                value={customerMobile}
                onChange={setCustomerMobile}
                placeholder="10-digit mobile"
              />
              <InputField
                label="Email (Optional)"
                type="email"
                value={customerEmail}
                onChange={setCustomerEmail}
                placeholder="customer@example.com"
              />
              <InputField
                label="Service Location (Optional)"
                value={serviceLocation}
                onChange={setServiceLocation}
                placeholder="Venue / site address if different"
              />
              <div className="sm:col-span-2">
                <InputField
                  label="Billing Address *"
                  value={billingAddress}
                  onChange={setBillingAddress}
                  placeholder="Complete billing address"
                />
              </div>
            </div>
          </div>

          {/* C. Bill Information */}
          <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5 sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
              Bill Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <InputField
                label="Bill Date *"
                type="date"
                value={billDate}
                onChange={setBillDate}
              />
              <InputField
                label="Due Date (Optional)"
                type="date"
                value={dueDate}
                onChange={setDueDate}
              />
              <InputField
                label="Order / Ref No. (Optional)"
                value={orderReference}
                onChange={setOrderReference}
                placeholder="e.g. Booking / Ref"
              />
            </div>
          </div>

          {/* D. Dynamic Items & Services Table */}
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
                Items &amp; Services
              </h2>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-3.5 py-2 text-xs font-semibold text-[#08090D] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add New Item
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-2xl border border-white/10 bg-[#08090D] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#F5B82E]">
                      Item #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      {catalogue.length > 0 && (
                        <select
                          aria-label={`Quick-pick item ${idx + 1} from catalogue`}
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) applyCatalogueToRow(idx, e.target.value)
                          }}
                          className="rounded-lg border border-white/12 bg-[#12141A] px-2.5 py-1 text-xs text-[#B8BAC2] focus:border-[#F5B82E] focus:outline-none"
                        >
                          <option value="">Quick-pick from Catalogue...</option>
                          {catalogue.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.itemName} ({c.defaultUnit})
                            </option>
                          ))}
                        </select>
                      )}
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          aria-label="Remove Item"
                          className="rounded-lg p-1 text-[#B8BAC2] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                        Item / Service Name *
                      </label>
                      <input
                        type="text"
                        value={item.itemName}
                        onChange={(e) =>
                          updateLineItem(idx, { itemName: e.target.value })
                        }
                        placeholder="Custom item or service"
                        className="w-full rounded-lg border border-white/12 bg-[#12141A] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            quantity: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full rounded-lg border border-white/12 bg-[#12141A] px-2.5 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                        Unit
                      </label>
                      <select
                        value={item.unit}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            unit: e.target.value as ItemUnit,
                          })
                        }
                        className="w-full rounded-lg border border-white/12 bg-[#12141A] px-2 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                        Rate (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.rate}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            rate: Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full rounded-lg border border-white/12 bg-[#12141A] px-2.5 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                      />
                    </div>

                    <div className="sm:col-span-9">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateLineItem(idx, { description: e.target.value })
                        }
                        placeholder="Optional item / service description"
                        className="w-full rounded-lg border border-white/8 bg-[#12141A]/70 px-3 py-1.5 text-xs text-[#B8BAC2] focus:border-[#F5B82E] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end sm:col-span-3">
                      <span className="text-xs font-bold text-[#F5B82E]">
                        Amount: {formatINR(item.amount)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Discounts, Optional Taxes & Charges */}
            <div className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as 'fixed' | 'percent')
                  }
                  className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                >
                  <option value="fixed">Fixed Amount (₹)</option>
                  <option value="percent">Percentage (%)</option>
                </select>
              </div>
              <NumberInput
                label={discountType === 'percent' ? 'Discount (%)' : 'Discount (₹)'}
                value={discountValue}
                onChange={setDiscountValue}
              />
              <NumberInput
                label="Transportation Charges (₹)"
                value={transportationCharges}
                onChange={setTransportationCharges}
              />
              <NumberInput
                label="Additional Charges (₹)"
                value={additionalCharges}
                onChange={setAdditionalCharges}
              />
              <InputField
                label="Tax Label (Optional)"
                value={taxLabel}
                onChange={setTaxLabel}
                placeholder="Blank if no tax"
              />
              <NumberInput
                label="Tax % (0 = No Tax)"
                value={taxPercent}
                onChange={setTaxPercent}
              />
            </div>

            {/* Notes & Terms */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                  Terms
                </label>
                <textarea
                  rows={2}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Recording (On Create) */}
          {!isEditMode && (
            <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5 sm:p-6">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-bold text-white">
                <input
                  type="checkbox"
                  checked={recordInitialPayment}
                  onChange={(e) => setRecordInitialPayment(e.target.checked)}
                  className="h-4 w-4 accent-[#F5B82E]"
                />
                Record Initial Payment Received Now
              </label>

              {recordInitialPayment && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <NumberInput
                    label="Amount Received (₹)"
                    value={paymentAmount}
                    onChange={setPaymentAmount}
                  />
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as PaymentMethod)
                      }
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <InputField
                    label="Payment Date"
                    type="date"
                    value={paymentDate}
                    onChange={setPaymentDate}
                  />
                  <InputField
                    label="Transaction Ref (Optional)"
                    value={transactionReference}
                    onChange={setTransactionReference}
                    placeholder="UPI / Bank reference"
                  />
                </div>
              )}
            </div>
          )}

          {/* Save Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outlineGold"
              disabled={saving}
              onClick={() => handleSave('draft')}
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => handleSave('finalized')}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Bill...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save &amp; Finalize Bill
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Right Live Cash-Memo Preview */}
        <div
          className={`xl:col-span-5 ${
            showMobilePreview ? 'block' : 'hidden xl:block'
          } print:col-span-12 print:block`}
        >
          <div className="sticky top-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#F5B82E] print:hidden">
              Live Cash-Memo Preview
            </p>
            <CashMemoPreview
              billNumber={isEditMode ? billNumberParam : 'NEW-BILL'}
              billDate={billDate}
              dueDate={dueDate}
              orderReference={orderReference}
              customer={{
                name: customerName,
                mobile: customerMobile,
                email: customerEmail,
                billingAddress,
                serviceLocation,
              }}
              items={items}
              subtotal={calc.subtotal}
              discountType={discountType}
              discountValue={discountValue}
              discountAmount={calc.discountAmount}
              taxLabel={taxLabel}
              taxPercent={taxPercent}
              taxAmount={calc.taxAmount}
              transportationCharges={transportationCharges}
              additionalCharges={additionalCharges}
              grandTotal={calc.grandTotal}
              amountPaid={calc.paid}
              balanceDue={calc.balanceDue}
              paymentStatus={calc.paymentStatus}
              status="draft"
              notes={notes}
              terms={terms}
              settings={settings}
            />
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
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

function NumberInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
        {label}
      </label>
      <input
        type="number"
        min={0}
        step="any"
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
      />
    </div>
  )
}
