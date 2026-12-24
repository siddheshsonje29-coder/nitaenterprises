import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  ExternalLink,
  History,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { CashMemoPreview } from '@/components/billing/CashMemoPreview'
import { Button } from '@/components/ui/Button'
import {
  cancelBill,
  fetchBillDetail,
  finalizeBill,
  PAYMENT_STATUS_BADGE,
  recordBillPayment,
  reviseBill,
  shareBillWhatsApp,
  type AuditLogRecord,
  type BillRecord,
  type BusinessSettingsRecord,
  type PaymentMethod,
  type PaymentRecord,
} from '@/services/billingApi'
import { formatINR } from '@/services/quotationApi'
import { apiUrl } from '@/lib/api'
import { cn } from '@/lib/utils'

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer', 'Other']

export function BillDetailPage() {
  const { id } = useParams<{ id: string }>()
  const billNumber = decodeURIComponent(id || '')
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [bill, setBill] = useState<BillRecord | null>(null)
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])
  const [settings, setSettings] = useState<BusinessSettingsRecord | null>(null)
  const [duplicatePrintMode, setDuplicatePrintMode] = useState(false)

  // Payment form state
  const [payAmount, setPayAmount] = useState(0)
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Cash')
  const [payDate, setPayDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [payRef, setPayRef] = useState('')
  const [recordingPay, setRecordingPay] = useState(false)

  // WhatsApp share state
  const [destPhone, setDestPhone] = useState('')
  const [waResult, setWaResult] = useState<{
    whatsappUrl: string
    businessFallbackUrl: string
    pdfUrl: string
    message: string
  } | null>(null)
  const [copiedWa, setCopiedWa] = useState(false)

  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)

  useEffect(() => {
    if (!billNumber) return
    fetchBillDetail(billNumber)
      .then((res) => {
        setBill(res.bill)
        setPayments(res.payments)
        setAuditLogs(res.auditLogs)
        setSettings(res.settings)
        setPayAmount(res.bill.balanceDue)
        setDestPhone(res.bill.customerDetailsSnapshot.mobile)
      })
      .catch((err) => {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Unable to load bill.',
        })
      })
      .finally(() => setLoading(false))
  }, [billNumber])

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault()
    if (!bill) return
    setRecordingPay(true)
    setFeedback(null)
    try {
      const res = await recordBillPayment(bill.billNumber, {
        amount: payAmount,
        paymentMethod: payMethod,
        paymentDate: payDate,
        transactionReference: payRef,
      })
      setBill(res.bill)
      setPayments(res.payments)
      setAuditLogs(res.auditLogs)
      setPayAmount(res.bill.balanceDue)
      setPayRef('')
      setFeedback({
        type: 'ok',
        text: `Payment of ${formatINR(res.payment.amount)} recorded successfully.`,
      })
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to record payment.',
      })
    } finally {
      setRecordingPay(false)
    }
  }

  async function handleFinalize() {
    if (!bill) return
    const res = await finalizeBill(bill.billNumber)
    setBill(res.bill)
    const detail = await fetchBillDetail(bill.billNumber)
    setAuditLogs(detail.auditLogs)
    setFeedback({ type: 'ok', text: `Bill ${bill.billNumber} finalized.` })
  }

  async function handleRevise() {
    if (!bill) return
    const res = await reviseBill(bill.billNumber)
    navigate(`/admin/billing/${encodeURIComponent(res.bill.billNumber)}/edit`)
  }

  async function handleCancel() {
    if (!bill) return
    const reason = window.prompt(
      `Cancel / Void bill ${bill.billNumber}? Enter reason:`,
      'Cancelled by admin',
    )
    if (reason === null) return
    const res = await cancelBill(bill.billNumber, reason)
    setBill(res.bill)
    const detail = await fetchBillDetail(bill.billNumber)
    setAuditLogs(detail.auditLogs)
    setFeedback({ type: 'ok', text: `Bill ${bill.billNumber} marked VOID / CANCELLED.` })
  }

  async function handleShareWhatsApp() {
    if (!bill) return
    const res = await shareBillWhatsApp(bill.billNumber, destPhone)
    setWaResult(res)
    const detail = await fetchBillDetail(bill.billNumber)
    setAuditLogs(detail.auditLogs)
    window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer')
  }

  function handlePrint(asDuplicate: boolean) {
    setDuplicatePrintMode(asDuplicate)
    window.setTimeout(() => window.print(), 80)
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Loading bill...
        </div>
      </AdminLayout>
    )
  }

  if (!bill || !settings) {
    return (
      <AdminLayout>
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300">
          Bill not found.
        </div>
      </AdminLayout>
    )
  }

  const payBadge = PAYMENT_STATUS_BADGE[bill.paymentStatus]

  return (
    <AdminLayout>
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <Link
            to="/admin/billing"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8BAC2] hover:text-[#F5B82E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Billing Dashboard
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {bill.billNumber}
            </h1>
            <span
              className={cn(
                'rounded-full border px-3 py-0.5 text-xs font-bold',
                payBadge.className,
              )}
            >
              {payBadge.label}
            </span>
            <span className="rounded-full border border-white/15 bg-[#12141A] px-3 py-0.5 text-xs font-semibold uppercase text-[#B8BAC2]">
              {bill.status}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {bill.status === 'draft' && (
            <>
              <Link
                to={`/admin/billing/${encodeURIComponent(bill.billNumber)}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5B82E]/40 bg-[#12141A] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#F5B82E]"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#F5B82E]" />
                Edit Draft
              </Link>
              <Button size="sm" onClick={handleFinalize}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finalize Bill
              </Button>
            </>
          )}

          {bill.status === 'finalized' && (
            <Button size="sm" variant="outlineGold" onClick={handleRevise}>
              <CopyPlus className="h-3.5 w-3.5" />
              Create Revised Draft
            </Button>
          )}

          <a
            href={apiUrl(`/api/admin/billing/${encodeURIComponent(bill.billNumber)}/pdf?download=1`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-3.5 py-2 text-xs font-semibold text-[#08090D]"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </a>

          <Button size="sm" variant="outlineGold" onClick={() => handlePrint(false)}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>

          <Button size="sm" variant="outlineGold" onClick={() => handlePrint(true)}>
            <Printer className="h-3.5 w-3.5" />
            Print Duplicate Copy
          </Button>

          {bill.status !== 'cancelled' && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-[#12141A] px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              <Ban className="h-3.5 w-3.5" />
              Void / Cancel
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            'mt-4 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm print:hidden',
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300',
          )}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Printable Cash-Memo Document */}
        <div className="lg:col-span-7 print:col-span-12">
          <CashMemoPreview
            billNumber={bill.billNumber}
            billDate={bill.billDate}
            dueDate={bill.dueDate}
            orderReference={bill.orderReference}
            customer={bill.customerDetailsSnapshot}
            items={bill.items}
            subtotal={bill.subtotal}
            discountType={bill.discountType}
            discountValue={bill.discountValue}
            discountAmount={bill.discountAmount}
            taxLabel={bill.taxDetails.taxLabel}
            taxPercent={bill.taxDetails.taxPercent}
            taxAmount={bill.taxDetails.taxAmount}
            transportationCharges={bill.transportationCharges}
            additionalCharges={bill.additionalCharges}
            grandTotal={bill.grandTotal}
            amountPaid={bill.amountPaid}
            balanceDue={bill.balanceDue}
            paymentStatus={bill.paymentStatus}
            status={bill.status}
            notes={bill.notes}
            terms={bill.terms}
            settings={settings}
            isDuplicateCopy={duplicatePrintMode}
          />
        </div>

        {/* Right: Payments, WhatsApp Sharing & Audit Trail */}
        <div className="space-y-6 lg:col-span-5 print:hidden">
          {/* Payment Recording & History */}
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
              Payment Management
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#08090D] p-3 text-center text-xs">
              <div>
                <span className="text-[#B8BAC2]">Total</span>
                <p className="mt-0.5 font-bold text-white">
                  {formatINR(bill.grandTotal)}
                </p>
              </div>
              <div>
                <span className="text-[#B8BAC2]">Paid</span>
                <p className="mt-0.5 font-bold text-emerald-400">
                  {formatINR(bill.amountPaid)}
                </p>
              </div>
              <div>
                <span className="text-[#B8BAC2]">Balance</span>
                <p className="mt-0.5 font-bold text-[#F5B82E]">
                  {formatINR(bill.balanceDue)}
                </p>
              </div>
            </div>

            {bill.status !== 'cancelled' && bill.balanceDue > 0 && (
              <form onSubmit={handleRecordPayment} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min={0.01}
                      max={bill.balanceDue}
                      step="any"
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                      Method
                    </label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                      Payment Date
                    </label>
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#B8BAC2]">
                      Transaction Ref
                    </label>
                    <input
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none"
                    />
                  </div>
                </div>
                <Button type="submit" size="sm" disabled={recordingPay} className="w-full">
                  <Plus className="h-3.5 w-3.5" />
                  {recordingPay ? 'Recording...' : 'Record Payment'}
                </Button>
              </form>
            )}

            {/* Payment History */}
            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="text-xs font-semibold text-[#B8BAC2]">
                Payment History ({payments.length})
              </p>
              {payments.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#B8BAC2]/75">
                  No payments recorded yet.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-[#08090D] px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {formatINR(p.amount)} • {p.paymentMethod}
                        </p>
                        <p className="text-[11px] text-[#B8BAC2]">
                          {p.paymentDate}
                          {p.transactionReference ? ` • Ref: ${p.transactionReference}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* WhatsApp Sharing */}
          <div className="rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
              Share Bill on WhatsApp
            </h2>
            <div className="mt-3 flex gap-2">
              <input
                type="tel"
                value={destPhone}
                onChange={(e) => setDestPhone(e.target.value)}
                placeholder="Destination 10-digit WhatsApp number"
                className="flex-1 rounded-xl border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-white focus:border-[#F5B82E] focus:outline-none"
              />
              <Button size="sm" onClick={handleShareWhatsApp}>
                <MessageCircle className="h-3.5 w-3.5" />
                Share
              </Button>
            </div>

            {waResult && (
              <div className="mt-3 space-y-2 rounded-2xl border border-[#F5B82E]/30 bg-[#08090D] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F5B82E]">
                    WhatsApp Message Ready
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(waResult.message)
                      setCopiedWa(true)
                      window.setTimeout(() => setCopiedWa(false), 1800)
                    }}
                    className="inline-flex items-center gap-1 text-[#B8BAC2] hover:text-[#F5B82E] cursor-pointer"
                  >
                    {copiedWa ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedWa ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] text-[#B8BAC2]">
                  {waResult.message}
                </pre>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href={waResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#F5B82E] hover:underline"
                  >
                    Open Customer Chat <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={waResult.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-white hover:underline"
                  >
                    Secure PDF Link <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Audit Logs */}
          <div className="rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-5">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#F5B82E]">
              <History className="h-4 w-4" />
              Audit History ({auditLogs.length})
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 text-xs">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/8 bg-[#08090D] p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase text-[#F5B82E]">
                      {log.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-[#B8BAC2]">
                      {log.timestamp.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#B8BAC2]">
                    By: {log.adminId}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
