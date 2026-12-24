import mongoose, { Schema } from 'mongoose'

const BusinessSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    businessName: { type: String, required: true },
    businessSubtitle: { type: String, required: true },
    owner: { type: String, required: true },
    phones: { type: [String], default: [] },
    email: { type: String, required: true },
    address: { type: String, required: true },
    defaultTerms: { type: String, default: '' },
    defaultTaxLabel: { type: String, default: '' },
    defaultTaxPercent: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
)

const CustomerSchema = new Schema(
  {
    customerId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    email: { type: String, default: '', trim: true },
    billingAddress: { type: String, required: true, trim: true },
    serviceLocation: { type: String, default: '', trim: true },
  },
  { timestamps: true },
)

const ProductServiceSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    defaultUnit: {
      type: String,
      enum: ['Piece', 'Hour', 'Day', 'Set', 'Job', 'Other'],
      default: 'Piece',
    },
    optionalDefaultRate: { type: Number, default: null, min: 0 },
    activeStatus: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
)

const BillItemSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0 },
    unit: {
      type: String,
      enum: ['Piece', 'Hour', 'Day', 'Set', 'Job', 'Other'],
      default: 'Piece',
    },
    rate: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const BillSchema = new Schema(
  {
    billNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerDetailsSnapshot: {
      name: { type: String, required: true },
      mobile: { type: String, required: true, index: true },
      email: { type: String, default: '' },
      billingAddress: { type: String, required: true },
      serviceLocation: { type: String, default: '' },
    },
    billDate: { type: String, required: true, index: true },
    dueDate: { type: String, default: '' },
    orderReference: { type: String, default: '' },
    items: { type: [BillItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discountType: { type: String, enum: ['fixed', 'percent'], default: 'fixed' },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxDetails: {
      taxLabel: { type: String, default: '' },
      taxPercent: { type: Number, default: 0, min: 0 },
      taxAmount: { type: Number, default: 0, min: 0 },
    },
    transportationCharges: { type: Number, default: 0, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partially_paid', 'unpaid'],
      default: 'unpaid',
      index: true,
    },
    notes: { type: String, default: '' },
    terms: { type: String, default: '' },
    pdfAccessToken: { type: String, required: true, unique: true, index: true },
    createdBy: { type: String, required: true },
    status: {
      type: String,
      enum: ['draft', 'finalized', 'cancelled'],
      default: 'draft',
      index: true,
    },
    cancelledAt: { type: String, default: '' },
    cancelledReason: { type: String, default: '' },
  },
  { timestamps: true },
)

const PaymentSchema = new Schema(
  {
    billId: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank Transfer', 'Other'],
      required: true,
    },
    paymentDate: { type: String, required: true },
    transactionReference: { type: String, default: '' },
    recordedBy: { type: String, required: true },
  },
  { timestamps: true },
)

const AuditLogSchema = new Schema({
  billId: { type: String, required: true, index: true },
  action: { type: String, required: true },
  previousValues: { type: Schema.Types.Mixed, default: null },
  newValues: { type: Schema.Types.Mixed, default: null },
  adminId: { type: String, required: true },
  timestamp: { type: String, required: true },
})

export const BusinessSettingsModel =
  mongoose.models.BusinessSettings ||
  mongoose.model('BusinessSettings', BusinessSettingsSchema)

export const CustomerModel =
  mongoose.models.Customer || mongoose.model('Customer', CustomerSchema)

export const ProductServiceModel =
  mongoose.models.ProductService ||
  mongoose.model('ProductService', ProductServiceSchema)

export const BillModel =
  mongoose.models.Bill || mongoose.model('Bill', BillSchema)

export const PaymentModel =
  mongoose.models.Payment || mongoose.model('Payment', PaymentSchema)

export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema)
