import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  fetchAdminQuotationDetail,
  formatINR,
  saveQuotationEditor,
  sendQuotationEmail,
  sendQuotationWhatsApp,
  STATUS_BADGE_MAP,
  updateAdminRequestStatus,
  type QuotationRecord,
  type QuotationRequestRecord,
  type QuotationRequestStatus,
} from '@/services/quotationApi'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Button } from '@/components/ui/Button'

interface EditorItem {
  name: string
  description: string
  quantity: number
  unitPrice: number
}

function defaultValidityDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  return d.toISOString().slice(0, 10)
}

export function AdminQuotationEditorPage() {
  const { id } = useParams<{ id: string }>()
  const requestId = decodeURIComponent(id || '')

  const [loading, setLoading] = useState(true)
  const [reqRecord, setReqRecord] = useState<QuotationRequestRecord | null>(null)
  const [quotation, setQuotation] = useState<QuotationRecord | null>(null)

  // Editor form state (zero invented defaults — all charges start at 0 until entered by admin)
  const [serviceDescription, setServiceDescription] = useState('')
  const [items, setItems] = useState<EditorItem[]>([
    { name: '', description: '', quantity: 1, unitPrice: 0 },
  ])
  const [labourCharges, setLabourCharges] = useState(0)
  const [transportationCharges, setTransportationCharges] = useState(0)
  const [additionalCharges, setAdditionalCharges] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [taxLabel, setTaxLabel] = useState('')
  const [taxPercent, setTaxPercent] = useState(0)
  const [advancePayment, setAdvancePayment] = useState(0)
  const [validityDate, setValidityDate] = useState(defaultValidityDate)
  const [terms, setTerms] = useState(
    'Equipment / service schedule confirmed upon booking approval. Final terms subject to mutual agreement.',
  )
  const [notes, setNotes] = useState('')

  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [sendingWa, setSendingWa] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [waPreview, setWaPreview] = useState<{
    whatsappUrl: string
    businessFallbackUrl: string
    pdfUrl: string
    message: string
  } | null>(null)
  const [copiedWa, setCopiedWa] = useState(false)

  useEffect(() => {
    if (!requestId) return
    let active = true
    fetchAdminQuotationDetail(requestId)
      .then(({ request, quotation: existingQuote }) => {
        if (!active) return
        setReqRecord(request)
        setQuotation(existingQuote)
        if (existingQuote) {
          setServiceDescription(existingQuote.serviceDescription)
          setItems(
            existingQuote.items.map((i) => ({
              name: i.name,
              description: i.description || '',
              quantity: i.quantity,
              unitPrice: i.unitPrice,
            })),
          )
          setLabourCharges(existingQuote.labourCharges)
          setTransportationCharges(existingQuote.transportationCharges)
          setAdditionalCharges(existingQuote.additionalCharges)
          setDiscount(existingQuote.discount)
          setTaxLabel(existingQuote.taxLabel)
          setTaxPercent(existingQuote.taxPercent)
          setAdvancePayment(existingQuote.advancePayment)
          setValidityDate(existingQuote.validityDate)
          setTerms(existingQuote.terms)
          setNotes(existingQuote.notes)
        } else {
          setServiceDescription(request.serviceTitle)
        }
      })
      .catch((err) => {
        if (!active) return
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to load request.',
        })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [requestId])

  // Exact formula preview matching server:
  // Subtotal = Sum(qty * unitPrice) + applicable charges
  // Final Total = Subtotal - Discount + Applicable Taxes
  const calc = useMemo(() => {
    const itemsSum = items.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0,
    )
    const subtotal =
      itemsSum +
      (Number(labourCharges) || 0) +
      (Number(transportationCharges) || 0) +
      (Number(additionalCharges) || 0)
    const safeDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0))
    const taxableBase = Math.max(0, subtotal - safeDiscount)
    const taxAmount =
      taxPercent > 0 ? Math.round(((taxableBase * taxPercent) / 100) * 100) / 100 : 0
    const finalTotal = taxableBase + taxAmount
    const safeAdvance = Math.min(finalTotal, Math.max(0, Number(advancePayment) || 0))
    const remainingAmount = Math.max(0, finalTotal - safeAdvance)
    return { subtotal, safeDiscount, taxAmount, finalTotal, remainingAmount }
  }, [
    items,
    labourCharges,
    transportationCharges,
    additionalCharges,
    discount,
    taxPercent,
    advancePayment,
  ])

  const updateItem = (
    idx: number,
    field: keyof EditorItem,
    value: string | number,
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    )
  }

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { name: '', description: '', quantity: 1, unitPrice: 0 },
    ])
  }

  const removeItem = (idx: number) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleSaveQuotation() {
    if (!reqRecord) return
    setSaving(true)
    setFeedback(null)
    try {
      const res = await saveQuotationEditor(reqRecord.requestId, {
        serviceDescription,
        items,
        labourCharges,
        transportationCharges,
        additionalCharges,
        discount,
        taxLabel,
        taxPercent,
        advancePayment,
        validityDate,
        terms,
        notes,
      })
      setQuotation(res.quotation)
      setReqRecord(res.request)
      setFeedback({
        type: 'success',
        text: `Quotation ${res.quotation.quotationNumber} saved successfully.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save quotation.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(nextStatus: QuotationRequestStatus) {
    if (!reqRecord) return
    setUpdatingStatus(true)
    setFeedback(null)
    try {
      const res = await updateAdminRequestStatus(reqRecord.requestId, nextStatus)
      setReqRecord(res.request)
      setFeedback({
        type: 'success',
        text: `Request status updated to ${STATUS_BADGE_MAP[nextStatus].label}.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update status.',
      })
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handleSendWhatsApp() {
    if (!reqRecord) return
    setSendingWa(true)
    setFeedback(null)
    try {
      const res = await sendQuotationWhatsApp(reqRecord.requestId)
      setQuotation(res.quotation)
      setReqRecord(res.request)
      setWaPreview({
        whatsappUrl: res.whatsappUrl,
        businessFallbackUrl: res.businessFallbackUrl,
        pdfUrl: res.pdfUrl,
        message: res.message,
      })
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer')
      setFeedback({
        type: 'success',
        text: 'WhatsApp quotation message prepared with secure PDF link.',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to prepare WhatsApp share.',
      })
    } finally {
      setSendingWa(false)
    }
  }

  async function handleSendEmail() {
    if (!reqRecord) return
    setSendingEmail(true)
    setFeedback(null)
    try {
      const res = await sendQuotationEmail(reqRecord.requestId)
      if (res.quotation) setQuotation(res.quotation)
      if (res.request) setReqRecord(res.request)
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: res.message || 'Quotation PDF emailed to customer.',
        })
      } else {
        setFeedback({
          type: 'error',
          text: res.error || 'Email delivery could not be completed.',
        })
      }
    } finally {
      setSendingEmail(false)
    }
  }

  async function handleCopyWa() {
    if (!waPreview) return
    await navigator.clipboard.writeText(waPreview.message).catch(() => undefined)
    setCopiedWa(true)
    window.setTimeout(() => setCopiedWa(false), 2000)
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Loading quotation workspace...
        </div>
      </AdminLayout>
    )
  }

  if (!reqRecord) {
    return (
      <AdminLayout>
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300">
          Quotation request not found.
        </div>
      </AdminLayout>
    )
  }

  const reqEntries = Object.entries(reqRecord.requirements || {})

  return (
    <AdminLayout>
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/quotations"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8BAC2] hover:text-[#F5B82E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Quotations Table
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {reqRecord.requestId}
            </h1>
            <span
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-bold',
                STATUS_BADGE_MAP[reqRecord.status].badgeClass,
              )}
            >
              {STATUS_BADGE_MAP[reqRecord.status].label}
            </span>
            {quotation && (
              <span className="rounded-full border border-[#F5B82E]/35 bg-[#12141A] px-3 py-1 text-xs font-semibold text-[#F5B82E]">
                Quote: {quotation.quotationNumber}
              </span>
            )}
          </div>
        </div>

        {/* Status Selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="req-status-select" className="text-xs text-[#B8BAC2]">
            Status:
          </label>
          <select
            id="req-status-select"
            disabled={updatingStatus}
            value={reqRecord.status}
            onChange={(e) =>
              handleStatusChange(e.target.value as QuotationRequestStatus)
            }
            className="rounded-xl border border-[#F5B82E]/35 bg-[#12141A] px-3 py-2 text-xs font-semibold text-white focus:border-[#F5B82E] focus:outline-none"
          >
            {Object.entries(STATUS_BADGE_MAP).map(([key, cfg]) => (
              <option key={key} value={key}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={cn(
            'mt-5 rounded-2xl border px-4 py-3 text-xs font-medium sm:text-sm',
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300',
          )}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Submitted Customer Details & Requirements */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
              Customer Information
            </h2>
            <dl className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <div>
                <dt className="text-[#B8BAC2]">Full Name</dt>
                <dd className="font-semibold text-white">
                  {reqRecord.customer.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-[#B8BAC2]">Mobile Number</dt>
                <dd className="font-semibold text-white">
                  {reqRecord.customer.mobile}
                </dd>
              </div>
              {reqRecord.customer.whatsapp && (
                <div>
                  <dt className="text-[#B8BAC2]">WhatsApp</dt>
                  <dd className="font-semibold text-white">
                    {reqRecord.customer.whatsapp}
                  </dd>
                </div>
              )}
              {reqRecord.customer.email && (
                <div>
                  <dt className="text-[#B8BAC2]">Email</dt>
                  <dd className="font-semibold text-white break-all">
                    {reqRecord.customer.email}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[#B8BAC2]">Service Location</dt>
                <dd className="text-white">{reqRecord.customer.address}</dd>
              </div>
              {reqRecord.customer.preferredDate && (
                <div>
                  <dt className="text-[#B8BAC2]">Preferred Date</dt>
                  <dd className="font-semibold text-white">
                    {reqRecord.customer.preferredDate}
                  </dd>
                </div>
              )}
              {reqRecord.customer.message && (
                <div>
                  <dt className="text-[#B8BAC2]">Customer Note</dt>
                  <dd className="text-white">{reqRecord.customer.message}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
              Submitted Requirements ({reqRecord.serviceTitle})
            </h2>
            <dl className="mt-4 space-y-2 text-xs sm:text-sm">
              {reqEntries.length === 0 ? (
                <p className="text-[#B8BAC2]">No extra fields specified.</p>
              ) : (
                reqEntries.map(([k, v]) => (
                  <div key={k}>
                    <dt className="capitalize text-[#B8BAC2]">
                      {k.replace(/([A-Z])/g, ' $1')}
                    </dt>
                    <dd className="font-medium text-white">
                      {Array.isArray(v) ? v.join(', ') : String(v)}
                    </dd>
                  </div>
                ))
              )}
            </dl>

            {reqRecord.attachments.length > 0 && (
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                  Uploaded Photos
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {reqRecord.attachments.map((att) => (
                    <a
                      key={att.filename}
                      href={apiUrl(att.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="overflow-hidden rounded-xl border border-white/10 bg-[#08090D]"
                    >
                      <img
                        src={apiUrl(att.url)}
                        alt={att.originalName}
                        className="h-24 w-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Quotation Editor & Actions */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Itemized Quotation Editor
                </h2>
                <p className="text-xs text-[#B8BAC2]">
                  Quotation Number:{' '}
                  <strong className="text-[#F5B82E]">
                    {quotation?.quotationNumber || 'Assigned automatically on save'}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {quotation && (
                  <>
                    <a
                      href={apiUrl(`/api/admin/quotations/${encodeURIComponent(reqRecord.requestId)}/pdf`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#F5B82E] hover:text-[#F5B82E]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#F5B82E]" />
                      View / Print PDF
                    </a>
                    <a
                      href={apiUrl(`/api/admin/quotations/${encodeURIComponent(reqRecord.requestId)}/pdf?download=1`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-3.5 py-2 text-xs font-semibold text-[#F5B82E] hover:border-[#F5B82E]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </a>
                  </>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                    Service Description *
                  </label>
                  <input
                    type="text"
                    value={serviceDescription}
                    onChange={(e) => setServiceDescription(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                    Validity Date *
                  </label>
                  <input
                    type="date"
                    value={validityDate}
                    onChange={(e) => setValidityDate(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                    Equipment / Material Line Items
                  </span>
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F5B82E]/40 bg-[#08090D] px-3 py-1.5 text-xs font-semibold text-[#F5B82E] hover:bg-[#F5B82E]/10 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Line Item
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2.5 rounded-2xl border border-white/10 bg-[#08090D] p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                          Equipment / Material Name *
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(idx, 'name', e.target.value)}
                          placeholder="e.g. Sound System Setup / Wiring Cable"
                          className="w-full rounded-lg border border-white/12 bg-[#12141A] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                          Qty
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(idx, 'quantity', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-white/12 bg-[#12141A] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                          Unit Price (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateItem(idx, 'unitPrice', Number(e.target.value))
                          }
                          className="w-full rounded-lg border border-white/12 bg-[#12141A] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="flex items-center justify-between sm:col-span-2 sm:justify-end sm:gap-2">
                        <span className="text-xs font-bold text-[#F5B82E]">
                          {formatINR(item.quantity * item.unitPrice)}
                        </span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            aria-label="Remove item"
                            className="rounded-lg p-1.5 text-[#B8BAC2] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="sm:col-span-12">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            updateItem(idx, 'description', e.target.value)
                          }
                          placeholder="Optional item note / description"
                          className="w-full rounded-lg border border-white/8 bg-[#12141A]/60 px-3 py-1.5 text-xs text-[#B8BAC2] placeholder:text-[#B8BAC2]/40 focus:border-[#F5B82E] focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Charges, Discount & Optional Tax */}
              <div className="grid gap-4 sm:grid-cols-3">
                <NumberField
                  label="Labour Charges (₹)"
                  value={labourCharges}
                  onChange={setLabourCharges}
                />
                <NumberField
                  label="Transportation Charges (₹)"
                  value={transportationCharges}
                  onChange={setTransportationCharges}
                />
                <NumberField
                  label="Additional Charges (₹)"
                  value={additionalCharges}
                  onChange={setAdditionalCharges}
                />
                <NumberField
                  label="Discount (₹)"
                  value={discount}
                  onChange={setDiscount}
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                    Tax Label (If Applicable)
                  </label>
                  <input
                    type="text"
                    value={taxLabel}
                    onChange={(e) => setTaxLabel(e.target.value)}
                    placeholder="Leave blank if no tax"
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
                  />
                </div>
                <NumberField
                  label="Tax % (0 if none)"
                  value={taxPercent}
                  onChange={setTaxPercent}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <NumberField
                  label="Advance Payment (₹)"
                  value={advancePayment}
                  onChange={setAdvancePayment}
                />
                <div className="sm:col-span-2 rounded-2xl border border-[#F5B82E]/30 bg-[#08090D] p-4 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#B8BAC2]">Subtotal</span>
                    <span className="font-semibold text-white">
                      {formatINR(calc.subtotal)}
                    </span>
                  </div>
                  {calc.safeDiscount > 0 && (
                    <div className="mt-1 flex justify-between">
                      <span className="text-[#B8BAC2]">Discount</span>
                      <span className="font-semibold text-emerald-400">
                        - {formatINR(calc.safeDiscount)}
                      </span>
                    </div>
                  )}
                  {calc.taxAmount > 0 && (
                    <div className="mt-1 flex justify-between">
                      <span className="text-[#B8BAC2]">
                        {taxLabel || 'Tax'} ({taxPercent}%)
                      </span>
                      <span className="font-semibold text-white">
                        {formatINR(calc.taxAmount)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-base font-bold">
                    <span className="text-[#F5B82E]">Final Total</span>
                    <span className="text-white">{formatINR(calc.finalTotal)}</span>
                  </div>
                  {advancePayment > 0 && (
                    <div className="mt-1 flex justify-between text-xs text-[#B8BAC2]">
                      <span>Remaining Balance</span>
                      <span className="font-semibold text-[#F5B82E]">
                        {formatINR(calc.remainingAmount)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                    Terms &amp; Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white focus:border-[#F5B82E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]">
                    Additional Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes for the customer"
                    className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Save & Delivery Buttons */}
              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                <Button onClick={handleSaveQuotation} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Quotation
                    </>
                  )}
                </Button>

                {quotation && (
                  <>
                    <Button
                      variant="outlineGold"
                      onClick={handleSendWhatsApp}
                      disabled={sendingWa}
                    >
                      <MessageCircle className="h-4 w-4 text-[#F5B82E]" />
                      Send Quotation on WhatsApp
                    </Button>

                    <Button
                      variant="outlineGold"
                      onClick={handleSendEmail}
                      disabled={sendingEmail}
                    >
                      {sendingEmail ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4 text-[#F5B82E]" />
                      )}
                      Send Quotation via Email
                    </Button>
                  </>
                )}
              </div>

              {/* WhatsApp Share Preview + Manual Fallback */}
              {waPreview && (
                <div className="rounded-2xl border border-[#F5B82E]/35 bg-[#08090D] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                      WhatsApp Message &amp; Manual Sharing Fallback
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWa}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-[#12141A] px-2.5 py-1 text-xs text-[#B8BAC2] hover:text-[#F5B82E] cursor-pointer"
                    >
                      {copiedWa ? (
                        <Check className="h-3.5 w-3.5 text-[#F5B82E]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedWa ? 'Copied' : 'Copy Message'}
                    </button>
                  </div>
                  <pre className="mt-2.5 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/8 bg-[#12141A] p-3 font-sans text-xs text-[#B8BAC2]">
                    {waPreview.message}
                  </pre>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs">
                    <a
                      href={waPreview.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#F5B82E] hover:underline"
                    >
                      Open Customer WhatsApp
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={waPreview.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
                    >
                      Direct PDF Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (n: number) => void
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
