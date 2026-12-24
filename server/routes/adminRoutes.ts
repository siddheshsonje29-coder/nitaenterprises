import bcrypt from 'bcryptjs'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { BUSINESS_CONSTANTS, CONFIG } from '../config.js'
import {
  ADMIN_COOKIE_NAME,
  type AuthenticatedRequest,
  requireAdmin,
  signAdminToken,
} from '../middleware/auth.js'
import {
  normalizeMobile,
  quotationStore,
} from '../repositories/quotationStore.js'
import { sendQuotationEmailToCustomer } from '../services/emailService.js'
import {
  formatINR,
  generateQuotationPdfBuffer,
} from '../services/pdfGenerator.js'
import type { QuotationRequestStatus } from '../types.js'

const router = Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes.' },
})

const VALID_STATUSES = new Set<QuotationRequestStatus>([
  'new',
  'under_review',
  'quotation_prepared',
  'quotation_sent',
  'accepted',
  'rejected',
  'expired',
])

router.post('/auth/login', loginLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' })
      return
    }

    const user = await quotationStore.findAdminByEmail(email)
    if (!user || user.role !== 'admin') {
      res.status(401).json({ error: 'Invalid credentials.' })
      return
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials.' })
      return
    }

    const token = signAdminToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: 'admin',
    })

    const isCrossSiteHttps =
      process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER)

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: isCrossSiteHttps ? 'none' : 'lax',
      secure: isCrossSiteHttps,
      maxAge: 12 * 60 * 60 * 1000,
    })

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      storageMode: quotationStore.getStorageMode(),
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Login failed.',
    })
  }
})

router.post('/auth/logout', (_req, res) => {
  const isCrossSiteHttps =
    process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER)
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isCrossSiteHttps ? 'none' : 'lax',
    secure: isCrossSiteHttps,
  })
  res.json({ ok: true })
})

router.get('/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.admin,
    storageMode: quotationStore.getStorageMode(),
  })
})

router.get('/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const stats = await quotationStore.getDashboardStats()
    res.json({ stats })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load stats.',
    })
  }
})

router.get('/admin/quotations', requireAdmin, async (req, res) => {
  try {
    const rows = await quotationStore.listQuotationRequests({
      search: String(req.query.search || ''),
      status: String(req.query.status || ''),
      serviceId: String(req.query.serviceId || ''),
      sortBy: (req.query.sortBy as 'createdAt' | 'preferredDate' | 'status' | 'requestId') || 'createdAt',
      sortDir: req.query.sortDir === 'asc' ? 'asc' : 'desc',
    })
    res.json({ requests: rows })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load requests.',
    })
  }
})

router.get('/admin/quotations/:id', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const requestRecord = await quotationStore.getQuotationRequestById(requestId)
    if (!requestRecord) {
      res.status(404).json({ error: 'Quotation request not found.' })
      return
    }
    const quotation = await quotationStore.getQuotationByRequestId(requestId)
    res.json({ request: requestRecord, quotation })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load request details.',
    })
  }
})

router.patch('/admin/quotations/:id/status', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const status = String(req.body?.status || '').trim() as QuotationRequestStatus
    const note = String(req.body?.note || '').trim()

    if (!VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid status value.' })
      return
    }

    const updated = await quotationStore.updateRequestStatus(
      requestId,
      status,
      note || `Status updated to ${status} by admin.`,
    )
    if (!updated) {
      res.status(404).json({ error: 'Quotation request not found.' })
      return
    }

    res.json({ request: updated })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update status.',
    })
  }
})

router.put('/admin/quotations/:id/editor', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const body = req.body as Record<string, unknown>

    const serviceDescription = String(body.serviceDescription || '').trim()
    const validityDate = String(body.validityDate || '').trim()
    const rawItems = Array.isArray(body.items) ? body.items : []

    if (!serviceDescription) {
      res.status(400).json({ error: 'Service description is required.' })
      return
    }
    if (!validityDate) {
      res.status(400).json({ error: 'Quotation validity date is required.' })
      return
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Add at least one line item to the quotation.' })
      return
    }

    const items = rawItems.map((raw) => {
      const item = raw as Record<string, unknown>
      const name = String(item.name || '').trim()
      const description = String(item.description || '').trim()
      const quantity = Number(item.quantity)
      const unitPrice = Number(item.unitPrice)
      if (!name) {
        throw new Error('Every line item must have an equipment/material name.')
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(`Invalid quantity for "${name}".`)
      }
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(`Invalid unit price for "${name}".`)
      }
      return { name, description, quantity, unitPrice }
    })

    const saved = await quotationStore.upsertQuotation({
      requestId,
      serviceDescription,
      items,
      labourCharges: Number(body.labourCharges || 0),
      transportationCharges: Number(body.transportationCharges || 0),
      additionalCharges: Number(body.additionalCharges || 0),
      discount: Number(body.discount || 0),
      taxLabel: String(body.taxLabel || ''),
      taxPercent: Number(body.taxPercent || 0),
      advancePayment: Number(body.advancePayment || 0),
      validityDate,
      terms: String(body.terms || ''),
      notes: String(body.notes || ''),
    })

    const updatedRequest = await quotationStore.getQuotationRequestById(requestId)
    res.json({ quotation: saved, request: updatedRequest })
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to save quotation.',
    })
  }
})

router.get('/admin/quotations/:id/pdf', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const quotation = await quotationStore.getQuotationByRequestId(requestId)
    if (!quotation) {
      res.status(404).json({
        error: 'Please save the quotation in the editor before generating the PDF.',
      })
      return
    }

    const pdfBuffer = await generateQuotationPdfBuffer(quotation)
    const disposition = req.query.download === '1' ? 'attachment' : 'inline'
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${quotation.quotationNumber}.pdf"`,
    )
    res.send(pdfBuffer)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'PDF generation failed.',
    })
  }
})

router.post('/admin/quotations/:id/send-whatsapp', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const quotation = await quotationStore.getQuotationByRequestId(requestId)
    const reqRecord = await quotationStore.getQuotationRequestById(requestId)

    if (!quotation || !reqRecord) {
      res.status(404).json({
        error: 'Prepare and save the quotation before sending on WhatsApp.',
      })
      return
    }

    const customerWa = normalizeMobile(
      reqRecord.customer.whatsapp || reqRecord.customer.mobile,
    )
    const targetPhone =
      customerWa.length === 10
        ? `91${customerWa}`
        : BUSINESS_CONSTANTS.whatsappNumber

    const apiBase =
      CONFIG.publicApiUrl || `${req.protocol}://${req.get('host')}`
    const pdfUrl = `${apiBase}/api/quotations/pdf/${quotation.pdfAccessToken}?download=1`

    const message = [
      `Dear ${quotation.customerDetails.fullName},`,
      `Greetings from *${BUSINESS_CONSTANTS.name} – ${BUSINESS_CONSTANTS.subtitle}*!`,
      ``,
      `Your quotation is ready:`,
      `*Quotation ID:* ${quotation.quotationNumber}`,
      `*Request ID:* ${quotation.requestId}`,
      `*Service:* ${quotation.serviceDescription}`,
      `*Final Quotation Amount:* ${formatINR(quotation.finalTotal)}`,
      `*Valid Until:* ${quotation.validityDate}`,
      ``,
      `*Download Quotation PDF:*`,
      pdfUrl,
      ``,
      `Track Status: ${CONFIG.publicAppUrl}/track-quotation`,
      `Confirmed Business WhatsApp: ${BUSINESS_CONSTANTS.whatsappDisplay}`,
    ].join('\n')

    const whatsappUrl = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`
    const businessFallbackUrl = `https://wa.me/${BUSINESS_CONSTANTS.whatsappNumber}?text=${encodeURIComponent(message)}`

    const markSent = req.body?.markAsSent !== false
    const updatedQuote = await quotationStore.recordQuotationSent(
      requestId,
      {
        channel: 'whatsapp',
        recipient: targetPhone,
        status: 'prepared',
        note: `WhatsApp link generated with PDF URL (${quotation.quotationNumber}).`,
      },
      markSent,
    )

    const updatedReq = await quotationStore.getQuotationRequestById(requestId)

    res.json({
      whatsappUrl,
      businessFallbackUrl,
      pdfUrl,
      message,
      quotation: updatedQuote,
      request: updatedReq,
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to prepare WhatsApp share.',
    })
  }
})

router.post('/admin/quotations/:id/send-email', requireAdmin, async (req, res) => {
  try {
    const requestId = String(req.params.id || '').trim()
    const quotation = await quotationStore.getQuotationByRequestId(requestId)
    const reqRecord = await quotationStore.getQuotationRequestById(requestId)

    if (!quotation || !reqRecord) {
      res.status(404).json({
        error: 'Prepare and save the quotation before sending via email.',
      })
      return
    }

    const pdfBuffer = await generateQuotationPdfBuffer(quotation)
    const result = await sendQuotationEmailToCustomer(
      reqRecord,
      quotation,
      pdfBuffer,
    )

    const recipient = quotation.customerDetails.email || reqRecord.customer.email || 'none'
    await quotationStore.recordQuotationSent(
      requestId,
      {
        channel: 'email',
        recipient,
        status: result.sent ? 'sent' : 'failed',
        note: result.reason || 'Quotation PDF emailed successfully.',
      },
      result.sent,
    )

    const updatedQuote = await quotationStore.getQuotationByRequestId(requestId)
    const updatedReq = await quotationStore.getQuotationRequestById(requestId)

    if (!result.sent) {
      res.status(422).json({
        sent: false,
        error: result.reason || 'Email delivery failed.',
        quotation: updatedQuote,
        request: updatedReq,
      })
      return
    }

    res.json({
      sent: true,
      message: `Quotation PDF sent to ${recipient}.`,
      quotation: updatedQuote,
      request: updatedReq,
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to send email.',
    })
  }
})

export default router
