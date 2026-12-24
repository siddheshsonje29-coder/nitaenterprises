import nodemailer from 'nodemailer'
import { BUSINESS_CONSTANTS, CONFIG } from '../config.js'
import type { QuotationRecord, QuotationRequestRecord } from '../types.js'
import { formatINR } from './pdfGenerator.js'

export interface EmailResult {
  sent: boolean
  reason?: string
}

function isSmtpConfigured(): boolean {
  return Boolean(CONFIG.smtp.host && CONFIG.smtp.user && CONFIG.smtp.pass)
}

function createTransporter() {
  return nodemailer.createTransport({
    host: CONFIG.smtp.host,
    port: CONFIG.smtp.port,
    secure: CONFIG.smtp.secure,
    auth: {
      user: CONFIG.smtp.user,
      pass: CONFIG.smtp.pass,
    },
  })
}

export async function sendOwnerNewRequestEmail(
  request: QuotationRequestRecord,
): Promise<EmailResult> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: 'SMTP email service is not configured in server environment variables.',
    }
  }

  try {
    const transporter = createTransporter()
    await transporter.sendMail({
      from: CONFIG.smtp.from,
      to: CONFIG.ownerNotificationEmail,
      subject: `New Quotation Request: ${request.requestId} (${request.serviceTitle})`,
      text: [
        `New quotation request received on Nita Enterprises website.`,
        ``,
        `Request ID: ${request.requestId}`,
        `Service: ${request.serviceTitle}`,
        `Customer: ${request.customer.fullName}`,
        `Mobile: ${request.customer.mobile}`,
        request.customer.whatsapp ? `WhatsApp: ${request.customer.whatsapp}` : '',
        request.customer.email ? `Email: ${request.customer.email}` : '',
        `Location: ${request.customer.address}`,
        request.customer.preferredDate
          ? `Preferred Date: ${request.customer.preferredDate}`
          : '',
        ``,
        `Log in to /admin/login to review requirements and prepare the quotation.`,
      ]
        .filter(Boolean)
        .join('\n'),
    })
    return { sent: true }
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Failed to send owner email notification.',
    }
  }
}

export async function sendQuotationEmailToCustomer(
  request: QuotationRequestRecord,
  quotation: QuotationRecord,
  pdfBuffer: Buffer,
): Promise<EmailResult> {
  const recipient = (quotation.customerDetails.email || request.customer.email || '').trim()
  if (!recipient) {
    return {
      sent: false,
      reason: 'Customer did not provide an email address.',
    }
  }

  if (!isSmtpConfigured()) {
    return {
      sent: false,
      reason: 'SMTP email service is not configured in server environment variables.',
    }
  }

  try {
    const transporter = createTransporter()
    await transporter.sendMail({
      from: CONFIG.smtp.from,
      to: recipient,
      replyTo: BUSINESS_CONSTANTS.email,
      subject: `Quotation ${quotation.quotationNumber} from ${BUSINESS_CONSTANTS.name}`,
      text: [
        `Dear ${quotation.customerDetails.fullName},`,
        ``,
        `Thank you for contacting ${BUSINESS_CONSTANTS.name} – ${BUSINESS_CONSTANTS.subtitle}.`,
        `Please find attached your itemized quotation (${quotation.quotationNumber}) for ${quotation.serviceDescription}.`,
        ``,
        `Request ID: ${quotation.requestId}`,
        `Final Total: ${formatINR(quotation.finalTotal)}`,
        `Valid Until: ${quotation.validityDate}`,
        ``,
        `You can also track your quotation status online at ${CONFIG.publicAppUrl}/track-quotation.`,
        ``,
        `Regards,`,
        `${BUSINESS_CONSTANTS.owner}`,
        `${BUSINESS_CONSTANTS.name}`,
        `Phone: ${BUSINESS_CONSTANTS.phones.join(' / ')}`,
      ].join('\n'),
      attachments: [
        {
          filename: `${quotation.quotationNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    })

    return { sent: true }
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Failed to send quotation email.',
    }
  }
}
