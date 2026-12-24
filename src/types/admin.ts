import type { ServiceId } from '@/data/business'

export type BookingStatus =
  | 'new_enquiry'
  | 'pending_review'
  | 'confirmed'
  | 'scheduled'
  | 'completed'
  | 'cancelled'

export type EventCategory =
  | 'Wedding'
  | 'Birthday'
  | 'Corporate Event'
  | 'School / College Event'
  | 'Other Event'

export type VenueType = 'Indoor' | 'Outdoor'

export type AudienceRange = 'Up to 50' | '50–150' | '150–300' | '300+'

export type SoundRequirement =
  | 'Not Required'
  | 'Speech & Microphones'
  | 'Music & Celebration Sound'
  | 'Full Event Sound Setup'

export type ProjectorRequirement =
  | 'Not Required'
  | 'Projector + Standard Screen'
  | 'Projector + Large Screen'

export type LightingRequirement =
  | 'Not Required'
  | 'Basic Stage Wash'
  | 'Ambient + Stage Lighting'

export interface EventSetupConfig {
  eventType: EventCategory
  customEventName: string
  venueType: VenueType
  audienceRange: AudienceRange
  soundRequirement: SoundRequirement
  projectorRequirement: ProjectorRequirement
  lightingRequirement: LightingRequirement
  eventDate: string
  additionalNotes: string
}

export type PropertyType = 'Home' | 'Shop'

export type BackupDuration =
  | '1–2 Hours'
  | '2–4 Hours'
  | '4–6 Hours'
  | '6+ Hours'

export type ExistingSetupOption =
  | 'None (Need New Setup)'
  | 'Have Inverter (Need Battery / Servicing)'
  | 'Have Battery (Need Inverter)'
  | 'Have Both (Need Servicing / Checkup)'

export interface PowerBackupConfig {
  propertyType: PropertyType
  appliances: string[]
  usageDuration: BackupDuration
  existingSetup: ExistingSetupOption
  preferredDate: string
  additionalNotes: string
}

/**
 * Future Admin-Ready Domain Models
 * Designed for seamless integration with backend inquiry, inventory,
 * availability calendar, customer database, and service history modules.
 */
export interface CustomerProfile {
  id: string
  name: string
  mobile: string
  area?: string
  createdAt: string
}

export interface EquipmentInventoryItem {
  id: string
  name: string
  category: 'Sound' | 'Lighting' | 'Projector' | 'Power Backup' | 'Electrical'
  quantityAvailable: number
  active: boolean
}

export interface AvailabilitySlot {
  date: string
  equipmentCategory: EquipmentInventoryItem['category']
  status: 'available' | 'reserved' | 'maintenance'
}

export interface ServiceRequestHistoryEntry {
  id: string
  customerId: string
  serviceId: ServiceId | 'combined-smart-enquiry'
  summary: string
  status: BookingStatus
  createdAt: string
}

export interface CustomerEnquiryPayload {
  id: string
  source: 'event-setup-builder' | 'power-backup-assistant'
  customerName: string
  customerArea: string
  selectedServices: string[]
  preferredDate: string
  summaryText: string
  whatsappMessage: string
  status: BookingStatus
  createdAt: string
  eventConfig?: EventSetupConfig
  powerConfig?: PowerBackupConfig
}

export interface EnquiryRepository {
  prepareAndDispatchWhatsApp: (
    payload: Omit<CustomerEnquiryPayload, 'id' | 'status' | 'createdAt'>,
  ) => CustomerEnquiryPayload
}
