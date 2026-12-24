import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'
import { AdminLayout } from '@/components/admin/AdminLayout'
import {
  fetchAdminQuotations,
  fetchDashboardStats,
  STATUS_BADGE_MAP,
  type DashboardStats,
  type QuotationRequestRecord,
} from '@/services/quotationApi'
import { cn } from '@/lib/utils'

const STAT_CARDS: { key: keyof DashboardStats; label: string }[] = [
  { key: 'total', label: 'Total Requests' },
  { key: 'new', label: 'New Requests' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'quotation_prepared', label: 'Quotation Prepared' },
  { key: 'quotation_sent', label: 'Quotation Sent' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'expired', label: 'Expired' },
]

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recent, setRecent] = useState<QuotationRequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetchDashboardStats(),
      fetchAdminQuotations({ sortBy: 'createdAt', sortDir: 'desc' }),
    ])
      .then(([s, q]) => {
        setStats(s.stats)
        setRecent(q.requests.slice(0, 6))
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load dashboard.',
        )
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Quotation Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#B8BAC2]">
            Overview of customer quotation requests and active quotes.
          </p>
        </div>

        <Link
          to="/admin/quotations"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-2.5 text-xs font-semibold text-[#08090D]"
        >
          Manage All Quotations
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Loading statistics...
        </div>
      ) : errorMsg ? (
        <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {errorMsg}
        </div>
      ) : (
        <>
          {/* 8 Stats Cards */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STAT_CARDS.map((card) => (
              <div
                key={card.key}
                className="rounded-2xl border border-[#F5B82E]/20 bg-[#12141A] p-5"
              >
                <span className="text-xs font-medium text-[#B8BAC2]">
                  {card.label}
                </span>
                <p className="mt-2 font-[var(--font-display)] text-3xl font-extrabold text-[#F5B82E]">
                  {stats ? stats[card.key] : 0}
                </p>
              </div>
            ))}
          </div>

          {/* Recent Requests */}
          <div className="mt-10 rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Recent Requests</h2>
              <Link
                to="/admin/quotations"
                className="text-xs font-semibold text-[#F5B82E] hover:underline"
              >
                View Full Table →
              </Link>
            </div>

            {recent.length === 0 ? (
              <p className="mt-6 text-sm text-[#B8BAC2]">
                No quotation requests submitted yet. Requests from /get-quotation will appear here.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[#F5B82E]">
                      <th className="py-3 pr-4">Request ID</th>
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">Mobile</th>
                      <th className="py-3 pr-4">Service</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {recent.map((r) => (
                      <tr key={r.requestId} className="hover:bg-white/3">
                        <td className="py-3 pr-4 font-bold text-white">
                          {r.requestId}
                        </td>
                        <td className="py-3 pr-4 text-white">
                          {r.customer.fullName}
                        </td>
                        <td className="py-3 pr-4 text-[#B8BAC2]">
                          {r.customer.mobile}
                        </td>
                        <td className="py-3 pr-4 text-[#B8BAC2]">
                          {r.serviceTitle}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={cn(
                              'inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                              STATUS_BADGE_MAP[r.status].badgeClass,
                            )}
                          >
                            {STATUS_BADGE_MAP[r.status].label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/admin/quotations/${encodeURIComponent(r.requestId)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#F5B82E]/40 bg-[#08090D] px-3 py-1.5 text-xs font-semibold text-[#F5B82E] hover:bg-[#F5B82E] hover:text-[#08090D]"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  )
}
