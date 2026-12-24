import mongoose, { Schema } from 'mongoose'

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin'], default: 'admin' },
  },
  { timestamps: true },
)

const CounterSchema = new Schema({
  key: { type: String, required: true, unique: true },
  seq: { type: Number, required: true, default: 0 },
})

const AttachmentSchema = new Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
  },
  { _id: false },
)

const QuotationRequestSchema = new Schema(
  {
    requestId: { type: String, required: true, unique: true, index: true },
    serviceId: {
      type: String,
      required: true,
      enum: [
        'sound-rental',
        'projector-rental',
        'electrical-repairs',
        'house-wiring',
        'battery-servicing',
        'battery-inverter-installation',
      ],
    },
    serviceTitle: { type: String, required: true },
    requirements: { type: Schema.Types.Mixed, default: {} },
    customer: {
      fullName: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true, index: true },
      whatsapp: { type: String, default: '', trim: true },
      email: { type: String, default: '', trim: true },
      address: { type: String, required: true, trim: true },
      preferredDate: { type: String, default: '' },
      message: { type: String, default: '' },
    },
    attachments: { type: [AttachmentSchema], default: [] },
    status: {
      type: String,
      enum: [
        'new',
        'under_review',
        'quotation_prepared',
        'quotation_sent',
        'accepted',
        'rejected',
        'expired',
      ],
      default: 'new',
      index: true,
    },
    statusHistory: {
      type: [
        {
          status: String,
          note: String,
          at: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
)

const LineItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const QuotationSchema = new Schema(
  {
    quotationNumber: { type: String, required: true, unique: true, index: true },
    requestId: { type: String, required: true, unique: true, index: true },
    customerDetails: {
      fullName: { type: String, required: true },
      mobile: { type: String, required: true },
      whatsapp: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: String, required: true },
      preferredDate: { type: String, default: '' },
      message: { type: String, default: '' },
    },
    serviceDescription: { type: String, required: true },
    items: { type: [LineItemSchema], default: [] },
    labourCharges: { type: Number, default: 0, min: 0 },
    transportationCharges: { type: Number, default: 0, min: 0 },
    additionalCharges: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxLabel: { type: String, default: '' },
    taxPercent: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    finalTotal: { type: Number, required: true, min: 0 },
    advancePayment: { type: Number, default: 0, min: 0 },
    remainingAmount: { type: Number, default: 0, min: 0 },
    issueDate: { type: String, required: true },
    validityDate: { type: String, required: true },
    terms: { type: String, default: '' },
    notes: { type: String, default: '' },
    pdfAccessToken: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['prepared', 'sent', 'accepted', 'rejected', 'expired'],
      default: 'prepared',
    },
    sentLogs: {
      type: [
        {
          channel: String,
          recipient: String,
          status: String,
          note: String,
          at: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
)

export const UserModel =
  mongoose.models.User || mongoose.model('User', UserSchema)
export const CounterModel =
  mongoose.models.Counter || mongoose.model('Counter', CounterSchema)
export const QuotationRequestModel =
  mongoose.models.QuotationRequest ||
  mongoose.model('QuotationRequest', QuotationRequestSchema)
export const QuotationModel =
  mongoose.models.Quotation || mongoose.model('Quotation', QuotationSchema)
