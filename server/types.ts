export type QuotationRequestStatus =
  | 'new'
  | 'under_review'
  | 'quotation_prepared'
  | 'quotation_sent'
  | 'accepted'
  | 'rejected'
  | 'expired'

export type ServiceId =
  | 'sound-rental'
  | 'projector-rental'
  | 'electrical-repairs'
  | 'house-wiring'
  | 'battery-servicing'
  | 'battery-inverter-installation'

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

export interface AdminUserRecord {
  id: string
  name: string
  email: string
  passwordHash: string
  role: 'admin'
  createdAt: string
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

export const SERVICE_TITLES: Record<ServiceId, string> = {
  'sound-rental': 'Sound System on Rent',
  'projector-rental': 'Projector & Screen on Rent',
  'electrical-repairs': 'Electrical Repairs',
  'house-wiring': 'House Wiring',
  'battery-servicing': 'Battery Servicing',
  'battery-inverter-installation': 'New Battery & Inverter Installation',
}

export const REQUEST_STATUS_LABELS: Record<QuotationRequestStatus, string> = {
  new: 'New Request',
  under_review: 'Under Review',
  quotation_prepared: 'Quotation Prepared',
  quotation_sent: 'Quotation Sent',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
}
