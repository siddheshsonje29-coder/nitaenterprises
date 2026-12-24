import { apiUrl } from '@/lib/api'

export type BillLifecycleStatus = 'draft' | 'finalized' | 'cancelled'
export type BillPaymentStatus = 'paid' | 'partially_paid' | 'unpaid'
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Other'
export type ItemUnit = 'Piece' | 'Hour' | 'Day' | 'Set' | 'Job' | 'Other'

export interface BusinessSettingsRecord {
  key: 'default'
  businessName: string
  businessSubtitle: string
  owner: string
  phones: string[]
  email: string
  address: string
  defaultTerms: string
  defaultTaxLabel: string
  defaultTaxPercent: number
  updatedAt: string
}

export interface CustomerRecord {
  customerId: string
  name: string
  mobile: string
  email: string
  billingAddress: string
  serviceLocation: string
  createdAt: string
  updatedAt: string
}

export interface ProductServiceRecord {
  id: string
  itemName: string
  description: string
  defaultUnit: ItemUnit
  optionalDefaultRate: number | null
  activeStatus: boolean
}

export interface BillLineItem {
  itemName: string
  description: string
  quantity: number
  unit: ItemUnit
  rate: number
  amount: number
}

export interface BillCustomerSnapshot {
  name: string
  mobile: string
  email: string
  billingAddress: string
  serviceLocation: string
}

export interface BillRecord {
  billNumber: string
  customerId: string
  customerDetailsSnapshot: BillCustomerSnapshot
  billDate: string
  dueDate: string
  orderReference: string
  items: BillLineItem[]
  subtotal: number
  discountType: 'fixed' | 'percent'
  discountValue: number
  discountAmount: number
  taxDetails: {
    taxLabel: string
    taxPercent: number
    taxAmount: number
  }
  transportationCharges: number
  additionalCharges: number
  grandTotal: number
  amountPaid: number
  balanceDue: number
  paymentStatus: BillPaymentStatus
  notes: string
  terms: string
  pdfAccessToken: string
  createdBy: string
  status: BillLifecycleStatus
  cancelledAt: string
  cancelledReason: string
  createdAt: string
  updatedAt: string
}

export interface PaymentRecord {
  id: string
  billId: string
  amount: number
  paymentMethod: PaymentMethod
  paymentDate: string
  transactionReference: string
  recordedBy: string
  createdAt: string
}

export interface AuditLogRecord {
  id: string
  billId: string
  action: string
  previousValues: Record<string, unknown> | null
  newValues: Record<string, unknown> | null
  adminId: string
  timestamp: string
}

export interface BillingStats {
  totalBills: number
  todaysBills: number
  totalBilledAmount: number
  amountReceived: number
  outstandingAmount: number
  paidBills: number
  partiallyPaidBills: number
  unpaidBills: number
}

export const PAYMENT_STATUS_BADGE: Record<
  BillPaymentStatus,
  { label: string; className: string }
> = {
  paid: {
    label: 'Paid',
    className: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
  },
  partially_paid: {
    label: 'Partially Paid',
    className: 'border-[#F5B82E]/50 bg-[#F5B82E]/15 text-[#F5B82E]',
  },
  unpaid: {
    label: 'Unpaid',
    className: 'border-rose-400/45 bg-rose-500/15 text-rose-300',
  },
}

export function numberToIndianRupeesWords(amount: number): string {
  const safe = Math.max(0, Number(amount) || 0)
  const rupees = Math.floor(safe)
  const paise = Math.round((safe - rupees) * 100)
  if (rupees === 0 && paise === 0) return 'Rupees Zero Only'

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ]
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ]

  function twoDigits(n: number): string {
    if (n === 0) return ''
    if (n < 20) return ones[n]
    const t = Math.floor(n / 10)
    const o = n % 10
    return o ? `${tens[t]} ${ones[o]}` : tens[t]
  }

  function convertInteger(n: number): string {
    if (n === 0) return ''
    const parts: string[] = []
    const crore = Math.floor(n / 10000000)
    const lakh = Math.floor((n % 10000000) / 100000)
    const thousand = Math.floor((n % 100000) / 1000)
    const hundred = Math.floor((n % 1000) / 100)
    const rest = n % 100
    if (crore > 0) parts.push(`${convertInteger(crore)} Crore`)
    if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`)
    if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`)
    if (hundred > 0) parts.push(`${ones[hundred]} Hundred`)
    if (rest > 0) parts.push(twoDigits(rest))
    return parts.join(' ').trim()
  }

  const rupeeWords = rupees > 0 ? `Rupees ${convertInteger(rupees)}` : ''
  const paiseWords = paise > 0 ? `and ${twoDigits(paise)} Paise` : ''
  return `${[rupeeWords, paiseWords].filter(Boolean).join(' ')} Only`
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

export function fetchBusinessSettings() {
  return apiJson<{ settings: BusinessSettingsRecord }>('/api/admin/settings')
}

export function updateBusinessSettings(payload: {
  businessName: string
  businessSubtitle: string
  owner: string
  phones: string[]
  email: string
  address: string
  defaultTerms: string
  defaultTaxLabel: string
  defaultTaxPercent: number
}) {
  return apiJson<{ settings: BusinessSettingsRecord }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function fetchCustomers(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : ''
  return apiJson<{ customers: CustomerRecord[] }>(`/api/admin/customers${q}`)
}

export function createCustomer(payload: BillCustomerSnapshot) {
  return apiJson<{ customer: CustomerRecord }>('/api/admin/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateCustomer(
  customerId: string,
  payload: Partial<BillCustomerSnapshot>,
) {
  return apiJson<{ customer: CustomerRecord }>(
    `/api/admin/customers/${encodeURIComponent(customerId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function fetchCatalogue() {
  return apiJson<{ items: ProductServiceRecord[] }>('/api/admin/catalogue')
}

export function createCatalogueItem(payload: {
  itemName: string
  description?: string
  defaultUnit: ItemUnit
  optionalDefaultRate?: number | null
}) {
  return apiJson<{ item: ProductServiceRecord }>('/api/admin/catalogue', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteCatalogueItem(id: string) {
  return apiJson<{ ok: boolean }>(
    `/api/admin/catalogue/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
}

export function fetchBillingStats() {
  return apiJson<{ stats: BillingStats }>('/api/admin/billing/stats')
}

export function fetchBills(params: {
  search?: string
  paymentStatus?: string
  status?: string
  fromDate?: string
  toDate?: string
}) {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.paymentStatus) query.set('paymentStatus', params.paymentStatus)
  if (params.status) query.set('status', params.status)
  if (params.fromDate) query.set('fromDate', params.fromDate)
  if (params.toDate) query.set('toDate', params.toDate)
  return apiJson<{ bills: BillRecord[] }>(
    `/api/admin/billing?${query.toString()}`,
  )
}

export function fetchBillDetail(billNumber: string) {
  return apiJson<{
    bill: BillRecord
    payments: PaymentRecord[]
    auditLogs: AuditLogRecord[]
    settings: BusinessSettingsRecord
  }>(`/api/admin/billing/${encodeURIComponent(billNumber)}`)
}

export function createBill(payload: Record<string, unknown>) {
  return apiJson<{ bill: BillRecord }>('/api/admin/billing', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBill(billNumber: string, payload: Record<string, unknown>) {
  return apiJson<{ bill: BillRecord }>(
    `/api/admin/billing/${encodeURIComponent(billNumber)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function finalizeBill(billNumber: string) {
  return apiJson<{ bill: BillRecord }>(
    `/api/admin/billing/${encodeURIComponent(billNumber)}/finalize`,
    { method: 'POST' },
  )
}

export function reviseBill(billNumber: string) {
  return apiJson<{ bill: BillRecord }>(
    `/api/admin/billing/${encodeURIComponent(billNumber)}/revise`,
    { method: 'POST' },
  )
}

export function cancelBill(billNumber: string, reason: string) {
  return apiJson<{ bill: BillRecord }>(
    `/api/admin/billing/${encodeURIComponent(billNumber)}/cancel`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  )
}

export function recordBillPayment(
  billNumber: string,
  payload: {
    amount: number
    paymentMethod: PaymentMethod
    paymentDate: string
    transactionReference?: string
  },
) {
  return apiJson<{
    bill: BillRecord
    payment: PaymentRecord
    payments: PaymentRecord[]
    auditLogs: AuditLogRecord[]
  }>(`/api/admin/billing/${encodeURIComponent(billNumber)}/payments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function shareBillWhatsApp(billNumber: string, destinationPhone?: string) {
  return apiJson<{
    whatsappUrl: string
    businessFallbackUrl: string
    pdfUrl: string
    message: string
  }>(`/api/admin/billing/${encodeURIComponent(billNumber)}/share-whatsapp`, {
    method: 'POST',
    body: JSON.stringify({ destinationPhone }),
  })
}
