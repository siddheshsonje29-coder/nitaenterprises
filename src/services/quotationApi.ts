import type { ServiceId } from '@/data/business'
import { apiUrl } from '@/lib/api'

export type QuotationRequestStatus =
  | 'new'
  | 'under_review'
  | 'quotation_prepared'
  | 'quotation_sent'
  | 'accepted'
  | 'rejected'
  | 'expired'

export interface UploadedAttachment {
  filename: string
  originalName: string
  mimetype: string
  size: number
  url: string
}

export interface CustomerDetails {
  fullName: string
  mobile: string
  whatsapp?: string
  email?: string
  address: string
  preferredDate?: string
  message?: string
}

export interface StatusHistoryEntry {
  status: QuotationRequestStatus
  note: string
  at: string
}

export interface QuotationRequestRecord {
  requestId: string
  serviceId: ServiceId
  serviceTitle: string
  requirements: Record<string, string | string[] | boolean>
  customer: CustomerDetails
  attachments: UploadedAttachment[]
  status: QuotationRequestStatus
  statusHistory: StatusHistoryEntry[]
  createdAt: string
  updatedAt: string
}

export interface QuotationLineItem {
  name: string
  description?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface SentLogEntry {
  channel: 'whatsapp' | 'email'
  recipient: string
  status: 'sent' | 'prepared' | 'failed'
  note?: string
  at: string
}

export interface QuotationRecord {
  quotationNumber: string
  requestId: string
  customerDetails: CustomerDetails
  serviceDescription: string
  items: QuotationLineItem[]
  labourCharges: number
  transportationCharges: number
  additionalCharges: number
  subtotal: number
  discount: number
  taxLabel: string
  taxPercent: number
  taxAmount: number
  finalTotal: number
  advancePayment: number
  remainingAmount: number
  issueDate: string
  validityDate: string
  terms: string
  notes: string
  pdfAccessToken: string
  status: 'prepared' | 'sent' | 'accepted' | 'rejected' | 'expired'
  sentLogs: SentLogEntry[]
  createdAt: string
  updatedAt: string
}

export interface DashboardStats {
  total: number
  new: number
  under_review: number
  quotation_prepared: number
  quotation_sent: number
  accepted: number
  rejected: number
  expired: number
}

export interface TrackQuotationResponse {
  request: {
    requestId: string
    serviceTitle: string
    customerName: string
    preferredDate: string
    status: QuotationRequestStatus
    statusHistory: StatusHistoryEntry[]
    createdAt: string
  }
  quotation: {
    quotationNumber: string
    serviceDescription: string
    items: QuotationLineItem[]
    labourCharges: number
    transportationCharges: number
    additionalCharges: number
    subtotal: number
    discount: number
    taxLabel: string
    taxPercent: number
    taxAmount: number
    finalTotal: number
    advancePayment: number
    remainingAmount: number
    issueDate: string
    validityDate: string
    terms: string
    notes: string
    status: QuotationRecord['status']
    pdfDownloadUrl: string
  } | null
}

export const STATUS_BADGE_MAP: Record<
  QuotationRequestStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: 'New Request',
    badgeClass: 'border-[#F5B82E]/50 bg-[#F5B82E]/15 text-[#F5B82E]',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'border-sky-400/40 bg-sky-500/12 text-sky-300',
  },
  quotation_prepared: {
    label: 'Quotation Prepared',
    badgeClass: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
  },
  quotation_sent: {
    label: 'Quotation Sent',
    badgeClass: 'border-indigo-400/45 bg-indigo-500/15 text-indigo-300',
  },
  accepted: {
    label: 'Accepted',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'border-rose-400/45 bg-rose-500/15 text-rose-300',
  },
  expired: {
    label: 'Expired',
    badgeClass: 'border-zinc-400/40 bg-zinc-500/15 text-zinc-300',
  },
}

export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

async function apiJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export async function submitQuotationRequest(formData: FormData) {
  const res = await fetch(apiUrl('/api/quotations/request'), {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })
  const data = (await res.json().catch(() => ({}))) as {
    requestId?: string
    serviceTitle?: string
    status?: QuotationRequestStatus
    createdAt?: string
    emailNotification?: { sent: boolean; reason?: string }
    error?: string
  }
  if (!res.ok || !data.requestId) {
    throw new Error(data.error || 'Failed to submit quotation request.')
  }
  return data as {
    requestId: string
    serviceTitle: string
    status: QuotationRequestStatus
    createdAt: string
    emailNotification: { sent: boolean; reason?: string }
  }
}

export function trackCustomerQuotation(id: string, mobile: string) {
  return apiJson<TrackQuotationResponse>('/api/quotations/track', {
    method: 'POST',
    body: JSON.stringify({ id, mobile }),
  })
}

export function respondToTrackedQuotation(
  id: string,
  mobile: string,
  decision: 'accepted' | 'rejected',
) {
  return apiJson<{ status: QuotationRequestStatus }>(
    '/api/quotations/track/respond',
    {
      method: 'POST',
      body: JSON.stringify({ id, mobile, decision }),
    },
  )
}

export function adminLogin(email: string, password: string) {
  return apiJson<{
    user: { id: string; name: string; email: string; role: 'admin' }
    storageMode: 'mongo' | 'sqlite'
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function adminLogout() {
  return apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
}

export function fetchAdminMe() {
  return apiJson<{
    user: { sub: string; email: string; name: string; role: 'admin' }
    storageMode: 'mongo' | 'sqlite'
  }>('/api/auth/me')
}

export function fetchDashboardStats() {
  return apiJson<{ stats: DashboardStats }>('/api/admin/stats')
}

export function fetchAdminQuotations(params: {
  search?: string
  status?: string
  serviceId?: string
  sortBy?: string
  sortDir?: string
}) {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.status) query.set('status', params.status)
  if (params.serviceId) query.set('serviceId', params.serviceId)
  if (params.sortBy) query.set('sortBy', params.sortBy)
  if (params.sortDir) query.set('sortDir', params.sortDir)
  return apiJson<{ requests: QuotationRequestRecord[] }>(
    `/api/admin/quotations?${query.toString()}`,
  )
}

export function fetchAdminQuotationDetail(requestId: string) {
  return apiJson<{
    request: QuotationRequestRecord
    quotation: QuotationRecord | null
  }>(`/api/admin/quotations/${encodeURIComponent(requestId)}`)
}

export function updateAdminRequestStatus(
  requestId: string,
  status: QuotationRequestStatus,
  note?: string,
) {
  return apiJson<{ request: QuotationRequestRecord }>(
    `/api/admin/quotations/${encodeURIComponent(requestId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    },
  )
}

export function saveQuotationEditor(
  requestId: string,
  payload: {
    serviceDescription: string
    items: { name: string; description?: string; quantity: number; unitPrice: number }[]
    labourCharges: number
    transportationCharges: number
    additionalCharges: number
    discount: number
    taxLabel: string
    taxPercent: number
    advancePayment: number
    validityDate: string
    terms: string
    notes: string
  },
) {
  return apiJson<{
    quotation: QuotationRecord
    request: QuotationRequestRecord
  }>(`/api/admin/quotations/${encodeURIComponent(requestId)}/editor`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function sendQuotationWhatsApp(requestId: string) {
  return apiJson<{
    whatsappUrl: string
    businessFallbackUrl: string
    pdfUrl: string
    message: string
    quotation: QuotationRecord
    request: QuotationRequestRecord
  }>(`/api/admin/quotations/${encodeURIComponent(requestId)}/send-whatsapp`, {
    method: 'POST',
    body: JSON.stringify({ markAsSent: true }),
  })
}

export async function sendQuotationEmail(requestId: string) {
  const res = await fetch(
    apiUrl(`/api/admin/quotations/${encodeURIComponent(requestId)}/send-email`),
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    },
  )
  const data = (await res.json()) as {
    sent?: boolean
    message?: string
    error?: string
    quotation?: QuotationRecord
    request?: QuotationRequestRecord
  }
  return { ok: res.ok && Boolean(data.sent), ...data }
}
