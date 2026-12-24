import { buildWhatsAppUrl } from '@/data/business'
import type {
  CustomerEnquiryPayload,
  EnquiryRepository,
} from '@/types/admin'

/**
 * Lightweight client-side adapter implementing the EnquiryRepository contract.
 * Currently dispatches structured enquiries to the confirmed WhatsApp channel
 * without inventing unconfigured backend endpoints. Ready to swap for a REST
 * or MongoDB/Express adapter when admin persistence is enabled.
 */
export const smartEnquiryRepository: EnquiryRepository = {
  prepareAndDispatchWhatsApp(payload) {
    const record: CustomerEnquiryPayload = {
      ...payload,
      id: `ENQ-${Date.now()}`,
      status: 'new_enquiry',
      createdAt: new Date().toISOString(),
    }

    const url = buildWhatsAppUrl(record.whatsappMessage)
    window.open(url, '_blank', 'noopener,noreferrer')
    return record
  },
}
