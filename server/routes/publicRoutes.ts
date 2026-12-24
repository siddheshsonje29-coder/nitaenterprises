import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { uploadSitePhotos } from '../middleware/upload.js'
import {
  normalizeMobile,
  quotationStore,
} from '../repositories/quotationStore.js'
import { sendOwnerNewRequestEmail } from '../services/emailService.js'
import { generateQuotationPdfBuffer } from '../services/pdfGenerator.js'
import {
  SERVICE_TITLES,
  type ServiceId,
  type UploadedAttachment,
} from '../types.js'

const router = Router()

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many quotation submissions. Please try again shortly.' },
})

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many tracking lookups. Please wait a few minutes.' },
})

router.post(
  '/quotations/request',
  submitLimiter,
  uploadSitePhotos.array('photos', 4),
  async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>

      const serviceId = String(body.serviceId || '').trim() as ServiceId
      if (!(serviceId in SERVICE_TITLES)) {
        res.status(400).json({ error: 'Please select a valid service.' })
        return
      }

      let customerRaw: Record<string, unknown> = {}
      if (typeof body.customer === 'string') {
        customerRaw = JSON.parse(body.customer)
      } else if (body.customer && typeof body.customer === 'object') {
        customerRaw = body.customer as Record<string, unknown>
      }

      let requirementsRaw: Record<string, string | string[] | boolean> = {}
      if (typeof body.requirements === 'string') {
        requirementsRaw = JSON.parse(body.requirements)
      } else if (body.requirements && typeof body.requirements === 'object') {
        requirementsRaw = body.requirements as Record<string, string | string[] | boolean>
      }

      const fullName = String(customerRaw.fullName || '').trim()
      const mobile = String(customerRaw.mobile || '').trim()
      const whatsapp = String(customerRaw.whatsapp || '').trim()
      const email = String(customerRaw.email || '').trim()
      const address = String(customerRaw.address || '').trim()
      const preferredDate = String(customerRaw.preferredDate || '').trim()
      const message = String(customerRaw.message || '').trim()
      const confirmed =
        body.confirmed === true || body.confirmed === 'true'

      if (!confirmed) {
        res.status(400).json({
          error: 'Please confirm that the provided information is correct.',
        })
        return
      }

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name is required.' })
        return
      }

      if (normalizeMobile(mobile).length !== 10) {
        res.status(400).json({
          error: 'Please enter a valid 10-digit mobile number.',
        })
        return
      }

      if (address.length < 5) {
        res.status(400).json({
          error: 'Complete service location / address is required.',
        })
        return
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' })
        return
      }

      const files = (req.files as Express.Multer.File[] | undefined) || []
      const attachments: UploadedAttachment[] = files.map((file) => ({
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        url: `/uploads/${file.filename}`,
      }))

      const saved = await quotationStore.createQuotationRequest({
        serviceId,
        serviceTitle: SERVICE_TITLES[serviceId],
        requirements: requirementsRaw,
        customer: {
          fullName,
          mobile,
          whatsapp,
          email,
          address,
          preferredDate,
          message,
        },
        attachments,
      })

      const emailNotification = await sendOwnerNewRequestEmail(saved)

      res.status(201).json({
        requestId: saved.requestId,
        serviceTitle: saved.serviceTitle,
        status: saved.status,
        createdAt: saved.createdAt,
        emailNotification,
      })
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to save quotation request.',
      })
    }
  },
)

router.post('/quotations/track', trackLimiter, async (req, res) => {
  try {
    const id = String(req.body?.id || '').trim()
    const mobile = String(req.body?.mobile || '').trim()

    if (!id || normalizeMobile(mobile).length < 10) {
      res.status(400).json({
        error: 'Enter both your Request / Quotation ID and 10-digit registered mobile number.',
      })
      return
    }

    const result = await quotationStore.trackCustomerQuotation(id, mobile)
    if (!result) {
      res.status(404).json({
        error: 'No matching quotation request found for this ID and mobile number.',
      })
      return
    }

    res.json(result)
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error ? err.message : 'Unable to retrieve quotation status.',
    })
  }
})

router.post('/quotations/track/respond', trackLimiter, async (req, res) => {
  try {
    const id = String(req.body?.id || '').trim()
    const mobile = String(req.body?.mobile || '').trim()
    const decision = String(req.body?.decision || '').trim()

    if (decision !== 'accepted' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be accepted or rejected.' })
      return
    }

    const result = await quotationStore.trackCustomerQuotation(id, mobile)
    if (!result || !result.quotation) {
      res.status(404).json({
        error: 'Matching prepared quotation not found.',
      })
      return
    }

    const updated = await quotationStore.updateRequestStatus(
      result.request.requestId,
      decision,
      `Customer marked quotation as ${decision} via tracking portal.`,
    )

    res.json({ status: updated?.status || decision })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update response.',
    })
  }
})

router.get('/quotations/pdf/:token', async (req, res) => {
  try {
    const token = String(req.params.token || '').trim()
    const quotation = await quotationStore.getQuotationByPdfToken(token)
    if (!quotation) {
      res.status(404).json({ error: 'Quotation PDF not found or invalid link.' })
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
      error: err instanceof Error ? err.message : 'Failed to generate PDF.',
    })
  }
})

export default router
