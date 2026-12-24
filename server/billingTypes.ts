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
  createdAt: string
  updatedAt: string
}

export interface BillLineItem {
  itemName: string
  description: string
  quantity: number
  unit: ItemUnit
  rate: number
  amount: number
}

export interface BillTaxDetails {
  taxLabel: string
  taxPercent: number
  taxAmount: number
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
  taxDetails: BillTaxDetails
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
  action:
    | 'created'
    | 'updated'
    | 'finalized'
    | 'payment_recorded'
    | 'cancelled'
    | 'revised_copy_created'
    | 'whatsapp_shared'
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
