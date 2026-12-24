import { Router } from 'express'
import { BUSINESS_CONSTANTS, CONFIG } from '../config.js'
import {
  type AuthenticatedRequest,
  requireAdmin,
} from '../middleware/auth.js'
import { billingStore } from '../repositories/billingStore.js'
import { normalizeMobile } from '../repositories/quotationStore.js'
import { generateBillPdfBuffer } from '../services/billPdfGenerator.js'
import { formatINR } from '../services/pdfGenerator.js'
import type { ItemUnit, PaymentMethod } from '../billingTypes.js'

const router = Router()

const VALID_UNITS = new Set<ItemUnit>([
  'Piece',
  'Hour',
  'Day',
  'Set',
  'Job',
  'Other',
])

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>([
  'Cash',
  'UPI',
  'Bank Transfer',
  'Other',
])

// Public secure token-based PDF download/view for WhatsApp links
router.get('/billing/pdf/:token', async (req, res) => {
  try {
    const token = String(req.params.token || '').trim()
    const bill = await billingStore.getBillByPdfToken(token)
    if (!bill) {
      res.status(404).json({ error: 'Bill PDF not found or invalid link.' })
      return
    }
    const settings = await billingStore.getBusinessSettings()
    const isDuplicateCopy = req.query.copy === 'duplicate'
    const pdfBuffer = await generateBillPdfBuffer(bill, settings, {
      isDuplicateCopy,
    })
    const disposition = req.query.download === '1' ? 'attachment' : 'inline'
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${bill.billNumber}.pdf"`,
    )
    res.send(pdfBuffer)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate bill PDF.',
    })
  }
})

// ---- Business Settings (Admin Only) ----
router.get('/admin/settings', requireAdmin, async (_req, res) => {
  try {
    const settings = await billingStore.getBusinessSettings()
    res.json({ settings })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load settings.',
    })
  }
})

router.put('/admin/settings', requireAdmin, async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>
    const businessName = String(body.businessName || '').trim()
    const businessSubtitle = String(body.businessSubtitle || '').trim()
    const owner = String(body.owner || '').trim()
    const email = String(body.email || '').trim()
    const address = String(body.address || '').trim()
    const phones = Array.isArray(body.phones)
      ? body.phones.map((p) => String(p).trim()).filter(Boolean)
      : []

    if (!businessName || !owner || !address || phones.length === 0) {
      res.status(400).json({
        error: 'Business name, owner, address, and at least one phone are required.',
      })
      return
    }

    const settings = await billingStore.updateBusinessSettings({
      businessName,
      businessSubtitle,
      owner,
      phones,
      email,
      address,
      defaultTerms: String(body.defaultTerms || ''),
      defaultTaxLabel: String(body.defaultTaxLabel || ''),
      defaultTaxPercent: Math.max(0, Number(body.defaultTaxPercent || 0)),
    })
    res.json({ settings })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to save settings.',
    })
  }
})

// ---- Customers (Admin Only) ----
router.get('/admin/customers', requireAdmin, async (req, res) => {
  try {
    const customers = await billingStore.listCustomers(
      String(req.query.search || ''),
    )
    res.json({ customers })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load customers.',
    })
  }
})

router.post('/admin/customers', requireAdmin, async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>
    const name = String(body.name || '').trim()
    const mobile = String(body.mobile || '').trim()
    const billingAddress = String(body.billingAddress || '').trim()

    if (name.length < 2) {
      res.status(400).json({ error: 'Customer name is required.' })
      return
    }
    if (normalizeMobile(mobile).length !== 10) {
      res.status(400).json({ error: 'Valid 10-digit mobile number is required.' })
      return
    }
    if (billingAddress.length < 3) {
      res.status(400).json({ error: 'Billing address is required.' })
      return
    }

    const customer = await billingStore.createOrFindCustomer({
      name,
      mobile,
      email: String(body.email || '').trim(),
      billingAddress,
      serviceLocation: String(body.serviceLocation || '').trim(),
    })
    res.status(201).json({ customer })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to save customer.',
    })
  }
})

router.put('/admin/customers/:id', requireAdmin, async (req, res) => {
  try {
    const customerId = String(req.params.id || '').trim()
    const body = req.body as Record<string, unknown>
    const updated = await billingStore.updateCustomer(customerId, {
      name: body.name !== undefined ? String(body.name) : undefined,
      mobile: body.mobile !== undefined ? String(body.mobile) : undefined,
      email: body.email !== undefined ? String(body.email) : undefined,
      billingAddress:
        body.billingAddress !== undefined ? String(body.billingAddress) : undefined,
      serviceLocation:
        body.serviceLocation !== undefined ? String(body.serviceLocation) : undefined,
    })
    res.json({ customer: updated })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to update customer.',
    })
  }
})

// ---- Catalogue (Admin Only) ----
router.get('/admin/catalogue', requireAdmin, async (_req, res) => {
  try {
    const items = await billingStore.listCatalogue(true)
    res.json({ items })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load catalogue.',
    })
  }
})

router.post('/admin/catalogue', requireAdmin, async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>
    const itemName = String(body.itemName || '').trim()
    const defaultUnit = String(body.defaultUnit || 'Piece') as ItemUnit
    if (!itemName) {
      res.status(400).json({ error: 'Item / service name is required.' })
      return
    }
    const created = await billingStore.createCatalogueItem({
      itemName,
      description: String(body.description || ''),
      defaultUnit: VALID_UNITS.has(defaultUnit) ? defaultUnit : 'Piece',
      optionalDefaultRate:
        body.optionalDefaultRate === null ||
        body.optionalDefaultRate === undefined ||
        body.optionalDefaultRate === ''
          ? null
          : Number(body.optionalDefaultRate),
    })
    res.status(201).json({ item: created })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to add catalogue item.',
    })
  }
})

router.delete('/admin/catalogue/:id', requireAdmin, async (req, res) => {
  try {
    await billingStore.deleteCatalogueItem(String(req.params.id || '').trim())
    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to delete item.',
    })
  }
})

// ---- Billing Dashboard & CRUD (Admin Only) ----
router.get('/admin/billing/stats', requireAdmin, async (_req, res) => {
  try {
    const stats = await billingStore.getBillingStats()
    res.json({ stats })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load billing stats.',
    })
  }
})

router.get('/admin/billing', requireAdmin, async (req, res) => {
  try {
    const bills = await billingStore.listBills({
      search: String(req.query.search || ''),
      paymentStatus: String(req.query.paymentStatus || ''),
      status: String(req.query.status || ''),
      fromDate: String(req.query.fromDate || ''),
      toDate: String(req.query.toDate || ''),
    })
    res.json({ bills })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load bills.',
    })
  }
})

function parseBillPayload(body: Record<string, unknown>) {
  const custRaw = (body.customerDetails || {}) as Record<string, unknown>
  const name = String(custRaw.name || '').trim()
  const mobile = String(custRaw.mobile || '').trim()
  const email = String(custRaw.email || '').trim()
  const billingAddress = String(custRaw.billingAddress || '').trim()
  const serviceLocation = String(custRaw.serviceLocation || '').trim()

  if (name.length < 2) throw new Error('Customer name is required.')
  if (normalizeMobile(mobile).length !== 10) {
    throw new Error('Valid 10-digit customer mobile number is required.')
  }
  if (billingAddress.length < 3) throw new Error('Billing address is required.')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Invalid customer email address.')
  }

  const billDate = String(body.billDate || '').trim()
  if (!billDate) throw new Error('Bill date is required.')

  const rawItems = Array.isArray(body.items) ? body.items : []
  if (rawItems.length === 0) throw new Error('Add at least one item or service.')

  const items = rawItems.map((raw) => {
    const item = raw as Record<string, unknown>
    const unit = String(item.unit || 'Piece') as ItemUnit
    return {
      itemName: String(item.itemName || '').trim(),
      description: String(item.description || '').trim(),
      quantity: Number(item.quantity),
      unit: VALID_UNITS.has(unit) ? unit : 'Piece',
      rate: Number(item.rate),
    }
  })

  const initialPayRaw = body.initialPayment as Record<string, unknown> | null | undefined
  let initialPayment: {
    amount: number
    paymentMethod: PaymentMethod
    paymentDate: string
    transactionReference?: string
  } | null = null

  if (initialPayRaw && Number(initialPayRaw.amount) > 0) {
    const method = String(initialPayRaw.paymentMethod || 'Cash') as PaymentMethod
    initialPayment = {
      amount: Number(initialPayRaw.amount),
      paymentMethod: VALID_PAYMENT_METHODS.has(method) ? method : 'Cash',
      paymentDate: String(initialPayRaw.paymentDate || billDate),
      transactionReference: String(initialPayRaw.transactionReference || ''),
    }
  }

  return {
    customerId: body.customerId ? String(body.customerId) : undefined,
    customerDetails: { name, mobile, email, billingAddress, serviceLocation },
    billDate,
    dueDate: String(body.dueDate || ''),
    orderReference: String(body.orderReference || ''),
    items,
    discountType: (body.discountType === 'percent' ? 'percent' : 'fixed') as
      | 'fixed'
      | 'percent',
    discountValue: Math.max(0, Number(body.discountValue || 0)),
    taxLabel: String(body.taxLabel || ''),
    taxPercent: Math.max(0, Number(body.taxPercent || 0)),
    transportationCharges: Math.max(0, Number(body.transportationCharges || 0)),
    additionalCharges: Math.max(0, Number(body.additionalCharges || 0)),
    notes: String(body.notes || ''),
    terms: String(body.terms || ''),
    status: (body.status === 'finalized' ? 'finalized' : 'draft') as
      | 'draft'
      | 'finalized',
    initialPayment,
  }
}

router.post('/admin/billing', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = parseBillPayload(req.body as Record<string, unknown>)
    const bill = await billingStore.createBill(
      parsed,
      req.admin?.email || 'admin',
    )
    res.status(201).json({ bill })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to create bill.',
    })
  }
})

router.get('/admin/billing/:billNumber', requireAdmin, async (req, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const bill = await billingStore.getBillByNumber(billNumber)
    if (!bill) {
      res.status(404).json({ error: 'Bill not found.' })
      return
    }
    const [payments, auditLogs, settings] = await Promise.all([
      billingStore.listPaymentsForBill(billNumber),
      billingStore.listAuditLogsForBill(billNumber),
      billingStore.getBusinessSettings(),
    ])
    res.json({ bill, payments, auditLogs, settings })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load bill details.',
    })
  }
})

router.put('/admin/billing/:billNumber', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const parsed = parseBillPayload(req.body as Record<string, unknown>)
    const updated = await billingStore.updateDraftBill(
      billNumber,
      parsed,
      req.admin?.email || 'admin',
    )
    res.json({ bill: updated })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update bill.'
    const statusCode = msg.includes('Finalized') || msg.includes('Cancelled') ? 409 : 400
    res.status(statusCode).json({ error: msg })
  }
})

router.post('/admin/billing/:billNumber/finalize', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const bill = await billingStore.finalizeBill(
      billNumber,
      req.admin?.email || 'admin',
    )
    res.json({ bill })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to finalize bill.',
    })
  }
})

router.post('/admin/billing/:billNumber/revise', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const revised = await billingStore.createRevisedDraftFromBill(
      billNumber,
      req.admin?.email || 'admin',
    )
    res.status(201).json({ bill: revised })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to create revised draft.',
    })
  }
})

router.post('/admin/billing/:billNumber/cancel', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const reason = String(req.body?.reason || '').trim()
    const bill = await billingStore.cancelBill(
      billNumber,
      reason,
      req.admin?.email || 'admin',
    )
    res.json({ bill })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to cancel bill.',
    })
  }
})

router.post('/admin/billing/:billNumber/payments', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const body = req.body as Record<string, unknown>
    const method = String(body.paymentMethod || 'Cash') as PaymentMethod
    if (!VALID_PAYMENT_METHODS.has(method)) {
      res.status(400).json({ error: 'Invalid payment method.' })
      return
    }
    const result = await billingStore.recordPayment(
      billNumber,
      {
        amount: Number(body.amount),
        paymentMethod: method,
        paymentDate: String(body.paymentDate || new Date().toISOString().slice(0, 10)),
        transactionReference: String(body.transactionReference || ''),
      },
      req.admin?.email || 'admin',
    )
    const [payments, auditLogs] = await Promise.all([
      billingStore.listPaymentsForBill(billNumber),
      billingStore.listAuditLogsForBill(billNumber),
    ])
    res.status(201).json({ ...result, payments, auditLogs })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Failed to record payment.',
    })
  }
})

router.get('/admin/billing/:billNumber/pdf', requireAdmin, async (req, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const bill = await billingStore.getBillByNumber(billNumber)
    if (!bill) {
      res.status(404).json({ error: 'Bill not found.' })
      return
    }
    const settings = await billingStore.getBusinessSettings()
    const isDuplicateCopy = req.query.copy === 'duplicate'
    const pdfBuffer = await generateBillPdfBuffer(bill, settings, {
      isDuplicateCopy,
    })
    const disposition = req.query.download === '1' ? 'attachment' : 'inline'
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${bill.billNumber}${isDuplicateCopy ? '-DUPLICATE' : ''}.pdf"`,
    )
    res.send(pdfBuffer)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'PDF generation failed.',
    })
  }
})

router.post('/admin/billing/:billNumber/share-whatsapp', requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const billNumber = String(req.params.billNumber || '').trim()
    const bill = await billingStore.getBillByNumber(billNumber)
    if (!bill) {
      res.status(404).json({ error: 'Bill not found.' })
      return
    }
    const settings = await billingStore.getBusinessSettings()
    const apiBase =
      CONFIG.publicApiUrl || `${req.protocol}://${req.get('host')}`
    const pdfUrl = `${apiBase}/api/billing/pdf/${bill.pdfAccessToken}?download=1`

    // Exact message structure specified in prompt Section 10:
    const message = [
      `Hello ${bill.customerDetailsSnapshot.name},`,
      `Thank you for choosing ${settings.businessName}.`,
      `Your bill number is ${bill.billNumber}.`,
      `Total Amount: ${formatINR(bill.grandTotal)}`,
      `Amount Paid: ${formatINR(bill.amountPaid)}`,
      `Balance Due: ${formatINR(bill.balanceDue)}`,
      `Please find your bill here: ${pdfUrl}`,
      `${settings.businessName}`,
      `${settings.businessSubtitle}`,
    ].join('\n')

    const customPhone = req.body?.destinationPhone
      ? normalizeMobile(String(req.body.destinationPhone))
      : normalizeMobile(bill.customerDetailsSnapshot.mobile)

    const targetPhone =
      customPhone.length === 10
        ? `91${customPhone}`
        : BUSINESS_CONSTANTS.whatsappNumber

    const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
    const businessFallbackUrl = `https://wa.me/${BUSINESS_CONSTANTS.whatsappNumber}?text=${encodeURIComponent(message)}`

    await billingStore.writeAuditLog({
      billId: billNumber,
      action: 'whatsapp_shared',
      previousValues: null,
      newValues: { destination: targetPhone },
      adminId: req.admin?.email || 'admin',
    })

    res.json({
      whatsappUrl,
      businessFallbackUrl,
      pdfUrl,
      message,
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to prepare WhatsApp share.',
    })
  }
})

export default router
