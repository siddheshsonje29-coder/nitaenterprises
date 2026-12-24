import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Loader2,
  SearchCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO } from '@/data/business'
import { apiUrl } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  formatINR,
  respondToTrackedQuotation,
  STATUS_BADGE_MAP,
  trackCustomerQuotation,
  type QuotationRequestStatus,
  type TrackQuotationResponse,
} from '@/services/quotationApi'
import { Button } from '@/components/ui/Button'

const PIPELINE_STEPS: { key: QuotationRequestStatus; label: string }[] = [
  { key: 'new', label: 'Request Received' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'quotation_prepared', label: 'Quotation Prepared' },
  { key: 'quotation_sent', label: 'Quotation Sent' },
]

export function TrackQuotationPage() {
  const [searchParams] = useSearchParams()
  const [idInput, setIdInput] = useState(searchParams.get('id') || '')
  const [mobileInput, setMobileInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [responding, setResponding] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [result, setResult] = useState<TrackQuotationResponse | null>(null)

  async function handleTrack(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)
    try {
      const data = await trackCustomerQuotation(idInput, mobileInput)
      setResult(data)
    } catch (err) {
      setResult(null)
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to find quotation.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleRespond(decision: 'accepted' | 'rejected') {
    if (!result) return
    setResponding(true)
    setErrorMsg(null)
    try {
      await respondToTrackedQuotation(idInput, mobileInput, decision)
      const refreshed = await trackCustomerQuotation(idInput, mobileInput)
      setResult(refreshed)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit response.',
      )
    } finally {
      setResponding(false)
    }
  }

  const currentIdx = result
    ? PIPELINE_STEPS.findIndex((s) => s.key === result.request.status)
    : -1

  return (
    <div className="min-h-screen bg-[#08090D] text-white">
      <header className="border-b border-[#F5B82E]/20 bg-[#08090D]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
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
              to="/get-quotation"
              className="rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-3.5 py-2 text-xs font-semibold text-[#08090D]"
            >
              Get Quotation
            </Link>
            <Link
              to="/"
              className="rounded-xl border border-white/10 bg-[#12141A] px-3.5 py-2 text-xs font-medium text-[#B8BAC2] hover:text-white"
            >
              Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
            <SearchCheck className="h-3.5 w-3.5" />
            Quotation Status Tracker
          </div>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            Track Your <span className="gold-gradient-text">Quotation</span>
          </h1>
          <p className="mt-2 text-sm text-[#B8BAC2]">
            Enter your Request ID (or Quotation ID) and registered mobile number to check status and download your PDF.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleTrack}
          className="mt-8 rounded-3xl border border-[#F5B82E]/25 bg-[#12141A] p-6 sm:p-7"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="track-id"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
              >
                Request / Quotation ID *
              </label>
              <input
                id="track-id"
                type="text"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                placeholder="e.g. NITA-2026-0001"
                className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-3 text-sm uppercase text-white placeholder:normal-case placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="track-mobile"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
              >
                Registered Mobile Number *
              </label>
              <input
                id="track-mobile"
                type="tel"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="10-digit registered mobile"
                className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300 sm:text-sm"
            >
              {errorMsg}
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <SearchCheck className="h-4 w-4" />
                  Track Quotation
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Result Panel */}
        {result && (
          <div className="mt-8 space-y-6">
            {/* Status Card */}
            <div className="rounded-3xl border border-[#F5B82E]/30 bg-[#12141A] p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                    {result.request.requestId}
                  </span>
                  <h2 className="mt-0.5 text-xl font-bold text-white">
                    {result.request.serviceTitle}
                  </h2>
                  <p className="text-xs text-[#B8BAC2]">
                    Customer: {result.request.customerName}
                    {result.request.preferredDate
                      ? ` • Preferred Date: ${result.request.preferredDate}`
                      : ''}
                  </p>
                </div>

                <span
                  className={cn(
                    'rounded-full border px-3.5 py-1 text-xs font-bold',
                    STATUS_BADGE_MAP[result.request.status].badgeClass,
                  )}
                >
                  {STATUS_BADGE_MAP[result.request.status].label}
                </span>
              </div>

              {/* Pipeline Progress */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PIPELINE_STEPS.map((step, idx) => {
                  const completed =
                    result.request.status === 'accepted' ||
                    result.request.status === 'rejected' ||
                    result.request.status === 'expired' ||
                    (currentIdx >= 0 && idx <= currentIdx)
                  return (
                    <div
                      key={step.key}
                      className={cn(
                        'rounded-2xl border p-3.5 text-center',
                        completed
                          ? 'border-[#F5B82E]/50 bg-[#F5B82E]/10'
                          : 'border-white/8 bg-[#08090D]',
                      )}
                    >
                      <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-[#08090D] text-[#F5B82E]">
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#B8BAC2]/50" />
                        )}
                      </div>
                      <p className="mt-2 text-xs font-semibold text-white">
                        {step.label}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Prepared Quotation View */}
            {result.quotation && (
              <div className="rounded-3xl border border-[#F5B82E]/30 bg-[#12141A] p-6 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                      Quotation {result.quotation.quotationNumber}
                    </span>
                    <h3 className="mt-0.5 text-lg font-bold text-white">
                      {result.quotation.serviceDescription}
                    </h3>
                    <p className="text-xs text-[#B8BAC2]">
                      Issued: {result.quotation.issueDate} • Valid Until:{' '}
                      {result.quotation.validityDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={apiUrl(result.quotation.pdfDownloadUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-[#F5B82E]/40 bg-[#08090D] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#F5B82E] hover:text-[#F5B82E]"
                    >
                      <FileText className="h-4 w-4 text-[#F5B82E]" />
                      View PDF
                    </a>
                    <a
                      href={apiUrl(`${result.quotation.pdfDownloadUrl}?download=1`)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-2.5 text-xs font-semibold text-[#08090D]"
                    >
                      <Download className="h-4 w-4" />
                      Download PDF
                    </a>
                  </div>
                </div>

                {/* Itemized Table */}
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[#F5B82E]">
                        <th className="pb-2.5 font-semibold">Item</th>
                        <th className="pb-2.5 text-right font-semibold">Qty</th>
                        <th className="pb-2.5 text-right font-semibold">Rate</th>
                        <th className="pb-2.5 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8 text-[#B8BAC2]">
                      {result.quotation.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 font-medium text-white">
                            {item.name}
                          </td>
                          <td className="py-2.5 text-right">{item.quantity}</td>
                          <td className="py-2.5 text-right">
                            {formatINR(item.unitPrice)}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-white">
                            {formatINR(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-5 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                  <div className="space-y-2 text-xs text-[#B8BAC2]">
                    {result.quotation.terms && (
                      <p>
                        <strong className="text-white">Terms:</strong>{' '}
                        {result.quotation.terms}
                      </p>
                    )}
                    {result.quotation.notes && (
                      <p>
                        <strong className="text-white">Notes:</strong>{' '}
                        {result.quotation.notes}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#08090D] p-4 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#B8BAC2]">Subtotal</span>
                      <span className="font-semibold text-white">
                        {formatINR(result.quotation.subtotal)}
                      </span>
                    </div>
                    {result.quotation.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#B8BAC2]">Discount</span>
                        <span className="font-semibold text-emerald-400">
                          - {formatINR(result.quotation.discount)}
                        </span>
                      </div>
                    )}
                    {result.quotation.taxAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#B8BAC2]">
                          {result.quotation.taxLabel || 'Tax'} (
                          {result.quotation.taxPercent}%)
                        </span>
                        <span className="font-semibold text-white">
                          {formatINR(result.quotation.taxAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold">
                      <span className="text-[#F5B82E]">Final Payable</span>
                      <span className="text-white">
                        {formatINR(result.quotation.finalTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Accept / Decline Actions */}
                {(result.request.status === 'quotation_prepared' ||
                  result.request.status === 'quotation_sent') && (
                  <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-5">
                    <Button
                      variant="outlineGold"
                      disabled={responding}
                      onClick={() => handleRespond('rejected')}
                    >
                      <ThumbsDown className="h-4 w-4" />
                      Decline Quotation
                    </Button>
                    <Button
                      disabled={responding}
                      onClick={() => handleRespond('accepted')}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      Accept Quotation
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
