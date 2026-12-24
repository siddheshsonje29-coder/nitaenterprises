import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpDown, Loader2, Search } from 'lucide-react'
import { SERVICES } from '@/data/business'
import { cn } from '@/lib/utils'
import {
  fetchAdminQuotations,
  STATUS_BADGE_MAP,
  type QuotationRequestRecord,
} from '@/services/quotationApi'
import { AdminLayout } from '@/components/admin/AdminLayout'

export function AdminQuotationsPage() {
  const [requests, setRequests] = useState<QuotationRequestRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'createdAt' | 'preferredDate' | 'status' | 'requestId'>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadData = useCallback(() => {
    setLoading(true)
    setErrorMsg(null)
    fetchAdminQuotations({
      search,
      status: statusFilter,
      serviceId: serviceFilter,
      sortBy,
      sortDir,
    })
      .then((res) => setRequests(res.requests))
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load table.'),
      )
      .finally(() => setLoading(false))
  }, [search, statusFilter, serviceFilter, sortBy, sortDir])

  useEffect(() => {
    const timer = window.setTimeout(loadData, 150)
    return () => window.clearTimeout(timer)
  }, [loadData])

  return (
    <AdminLayout>
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Quotation Requests
        </h1>
        <p className="mt-1 text-sm text-[#B8BAC2]">
          Search, filter, sort, and open any request to prepare or send a quotation.
        </p>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#B8BAC2]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, mobile..."
            className="w-full rounded-xl border border-white/12 bg-[#08090D] py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-[#B8BAC2]/50 focus:border-[#F5B82E] focus:outline-none sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        >
          <option value="all">All Statuses</option>
          {Object.entries(STATUS_BADGE_MAP).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by service"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
        >
          <option value="all">All Services</option>
          {SERVICES.map((svc) => (
            <option key={svc.id} value={svc.id}>
              {svc.title}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Sort field"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'createdAt' | 'preferredDate' | 'status' | 'requestId',
              )
            }
            className="flex-1 rounded-xl border border-white/12 bg-[#08090D] px-3 py-2.5 text-xs text-white focus:border-[#F5B82E] focus:outline-none sm:text-sm"
          >
            <option value="createdAt">Sort: Request Date</option>
            <option value="preferredDate">Sort: Preferred Date</option>
            <option value="status">Sort: Status</option>
            <option value="requestId">Sort: Request ID</option>
          </select>
          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            aria-label="Toggle sort direction"
            className="inline-flex items-center justify-center rounded-xl border border-white/12 bg-[#08090D] px-3 text-[#F5B82E] hover:border-[#F5B82E] cursor-pointer"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="mt-6 rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] p-4 sm:p-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#B8BAC2]">
            <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
            Loading quotation requests...
          </div>
        ) : errorMsg ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
            {errorMsg}
          </div>
        ) : requests.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#B8BAC2]">
            No quotation requests match your current search or filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[#F5B82E]">
                  <th className="py-3 pr-4">Request ID</th>
                  <th className="py-3 pr-4">Customer Name</th>
                  <th className="py-3 pr-4">Contact Number</th>
                  <th className="py-3 pr-4">Selected Service</th>
                  <th className="py-3 pr-4">Request Date</th>
                  <th className="py-3 pr-4">Preferred Date</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {requests.map((r) => (
                  <tr key={r.requestId} className="hover:bg-white/3">
                    <td className="py-3.5 pr-4 font-bold text-white whitespace-nowrap">
                      {r.requestId}
                    </td>
                    <td className="py-3.5 pr-4 text-white">
                      {r.customer.fullName}
                    </td>
                    <td className="py-3.5 pr-4 text-[#B8BAC2]">
                      {r.customer.mobile}
                    </td>
                    <td className="py-3.5 pr-4 text-[#B8BAC2]">
                      {r.serviceTitle}
                    </td>
                    <td className="py-3.5 pr-4 text-[#B8BAC2] whitespace-nowrap">
                      {r.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3.5 pr-4 text-[#B8BAC2] whitespace-nowrap">
                      {r.customer.preferredDate || '—'}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          STATUS_BADGE_MAP[r.status].badgeClass,
                        )}
                      >
                        {STATUS_BADGE_MAP[r.status].label}
                      </span>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/quotations/${encodeURIComponent(r.requestId)}`}
                        className="inline-flex items-center rounded-lg bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-3 py-1.5 text-xs font-semibold text-[#08090D]"
                      >
                        Prepare / Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
