import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  Download,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Printer,
  Search,
  Share2,
} from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  cancelBill,
  fetchBillingStats,
  fetchBills,
  PAYMENT_STATUS_BADGE,
  shareBillWhatsApp,
  type BillingStats,
  type BillRecord,
} from '@/services/billingApi'
import { formatINR } from '@/services/quotationApi'
import { apiUrl } from '@/lib/api'
import { cn } from '@/lib/utils'

export function BillingDashboardPage() {
  const [stats, setStats] = useState<BillingStats | null>(null)
  const [bills, setBills] = useState<BillRecord[]>([])
  const [search, setSearch] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [billStatus, setBillStatus] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadData = useCallback(() => {
    setLoading(true)
    Promise.all([
      fetchBillingStats(),
      fetchBills({
        search,
        paymentStatus,
        status: billStatus,
        fromDate,
        toDate,
      }),
    ])
      .then(([s, b]) => {
        setStats(s.stats)
        setBills(b.bills)
      })
      .finally(() => setLoading(false))
  }, [search, paymentStatus, billStatus, fromDate, toDate])

  useEffect(() => {
    const t = window.setTimeout(loadData, 150)
    return () => window.clearTimeout(t)
  }, [loadData])

  async function handleShare(billNumber: string) {
    try {
      const res = await shareBillWhatsApp(billNumber)
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer')
      setFeedback(`Prepared WhatsApp share link for ${billNumber}.`)
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to share bill on WhatsApp.',
      )
    }
  }

  async function handleCancel(billNumber: string) {
    const reason = window.prompt(
      `Cancel / Void bill ${billNumber}? Enter cancellation reason (bill record & number will be preserved):`,
      'Cancelled by admin',
    )
    if (reason === null) return
    await cancelBill(billNumber, reason)
    setFeedback(`Bill ${billNumber} marked as VOID / CANCELLED.`)
    loadData()
  }

  const kpiCards = [
    { label: 'Total Bills', value: String(stats?.totalBills ?? 0) },
    { label: "Today's Bills", value: String(stats?.todaysBills ?? 0) },
    {
      label: 'Total Billed Amount',
      value: formatINR(stats?.totalBilledAmount ?? 0),
    },
    { label: 'Amount Received', value: formatINR(stats?.amountReceived ?? 0) },
    {
      label: 'Outstanding Amount',
      value: formatINR(stats?.outstandingAmount ?? 0),
    },
    { label: 'Paid Bills', value: String(stats?.paidBills ?? 0) },
    {
      label: 'Partially Paid Bills',
      value: String(stats?.partiallyPaidBills ?? 0),
    },
    { label: 'Unpaid Bills', value: String(stats?.unpaidBills ?? 0) },
  ]

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Billing &amp; Invoices
          </h1>
          <p className="mt-1 text-sm text-[#B8BAC2]">
            Create direct customer Cash-Memos/Bills, track payments, print, and share PDFs.
          </p>
        </div>

        <Link
          to="/admin/billing/create"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-5 py-3 text-sm font-semibold text-[#08090D] shadow-[0_8px_24px_-6px_rgba(245,184,46,0.5)]"
        >
          <Plus className="h-4 w-4" />
          Create New Bill
        </Link>
      </div>

      {/* 8 KPI Cards */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#F5B82E]/20 bg-[#12141A] p-4 sm:p-5"
          >
            <span className="text-xs font-medium text-[#B8BAC2]">
              {card.label}
            </span>
            <p className="mt-2 font-[var(--font-display)] text-xl font-extrabold text-[#F5B82E] sm:text-2xl">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="mt-7 grid gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#B8BAC2]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Bill #, customer, mobile..."
            className="w-full rounded-xl border border-white/12 bg-[#08090D] py-2.5 pl-9 pr-3 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by payment status"
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        >
          <option value="all">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="partially_paid">Partially Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>

        <select
          aria-label="Filter by bill lifecycle status"
          value={billStatus}
          onChange={(e) => setBillStatus(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        >
          <option value="all">All Bill States</option>
          <option value="draft">Draft</option>
          <option value="finalized">Finalized</option>
          <option value="cancelled">Cancelled / Void</option>
        </select>

        <input
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        />

        <input
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white [color-scheme:dark] focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        />
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-[#F5B82E]/35 bg-[#12141A] px-4 py-2.5 text-xs text-[#F5B82E]">
          {feedback}
        </div>
      )}

      {/* Recent Bills Table */}
      <div className="mt-6 rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-4 sm:p-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#B8BAC2]">
            <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
            Loading bills...
          </div>
        ) : bills.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-[#B8BAC2]">
              No bills found yet. Click &ldquo;Create New Bill&rdquo; to issue your first bill directly.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[#F5B82E]">
                  <th className="py-3 pr-3">Bill Number</th>
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 pr-3">Customer Name</th>
                  <th className="py-3 pr-3">Mobile Number</th>
                  <th className="py-3 pr-3 text-right">Total Amount</th>
                  <th className="py-3 pr-3 text-right">Amount Paid</th>
                  <th className="py-3 pr-3 text-right">Balance Due</th>
                  <th className="py-3 pr-3">Payment Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {bills.map((bill) => {
                  const payBadge = PAYMENT_STATUS_BADGE[bill.paymentStatus]
                  return (
                    <tr key={bill.billNumber} className="hover:bg-white/3">
                      <td className="py-3.5 pr-3 whitespace-nowrap">
                        <span className="font-bold text-white">
                          {bill.billNumber}
                        </span>
                        {bill.status === 'cancelled' && (
                          <span className="ml-1.5 rounded bg-rose-600/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            VOID
                          </span>
                        )}
                        {bill.status === 'draft' && (
                          <span className="ml-1.5 rounded border border-white/25 px-1.5 py-0.5 text-[10px] text-[#B8BAC2]">
                            DRAFT
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-3 text-[#B8BAC2] whitespace-nowrap">
                        {bill.billDate}
                      </td>
                      <td className="py-3.5 pr-3 font-medium text-white">
                        {bill.customerDetailsSnapshot.name}
                      </td>
                      <td className="py-3.5 pr-3 text-[#B8BAC2]">
                        {bill.customerDetailsSnapshot.mobile}
                      </td>
                      <td className="py-3.5 pr-3 text-right font-semibold text-white whitespace-nowrap">
                        {formatINR(bill.grandTotal)}
                      </td>
                      <td className="py-3.5 pr-3 text-right text-emerald-300 whitespace-nowrap">
                        {formatINR(bill.amountPaid)}
                      </td>
                      <td className="py-3.5 pr-3 text-right font-semibold text-[#F5B82E] whitespace-nowrap">
                        {formatINR(bill.balanceDue)}
                      </td>
                      <td className="py-3.5 pr-3 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                            payBadge.className,
                          )}
                        >
                          {payBadge.label}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/admin/billing/${encodeURIComponent(bill.billNumber)}`}
                            title="View Bill"
                            className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-[#F5B82E] hover:text-[#F5B82E]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>

                          {bill.status === 'draft' && (
                            <Link
                              to={`/admin/billing/${encodeURIComponent(bill.billNumber)}/edit`}
                              title="Edit Draft Bill"
                              className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-[#F5B82E] hover:text-[#F5B82E]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                          )}

                          <a
                            href={apiUrl(`/api/admin/billing/${encodeURIComponent(bill.billNumber)}/pdf?download=1`)}
                            title="Download PDF"
                            className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-[#F5B82E] hover:text-[#F5B82E]"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>

                          <a
                            href={apiUrl(`/api/admin/billing/${encodeURIComponent(bill.billNumber)}/pdf`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Print / Open PDF"
                            className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-[#F5B82E] hover:text-[#F5B82E]"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleShare(bill.billNumber)}
                            title="Share on WhatsApp"
                            className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-[#F5B82E] hover:text-[#F5B82E] cursor-pointer"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>

                          {bill.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleCancel(bill.billNumber)}
                              title="Cancel / Void Bill"
                              className="rounded-lg border border-white/12 bg-[#08090D] p-1.5 text-[#B8BAC2] hover:border-rose-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
