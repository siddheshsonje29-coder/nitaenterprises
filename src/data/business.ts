export type ServiceId =
  | 'sound-rental'
  | 'projector-rental'
  | 'electrical-repairs'
  | 'house-wiring'
  | 'battery-servicing'
  | 'battery-inverter-installation'

export interface ServiceItem {
  id: ServiceId
  title: string
  shortDescription: string
  overview: string
  benefits: string[]
  highlights: string[]
  categoryLabel: string
  ctaLabel: string
}

export const BUSINESS_INFO = {
  businessName: 'Nita Enterprises',
  brandSubtitle: 'Lighting and Sound System',
  fullTitle: 'Nita Enterprises – Lighting and Sound System',
  owner: 'Chandrakant Sonje',
  phones: [
    { display: '9594986311', href: 'tel:+919594986311', label: 'Primary Call' },
    { display: '8591316358', href: 'tel:+918591316358', label: 'Call / WhatsApp' },
  ],
  whatsappNumber: '918591316358',
  whatsappDisplay: '8591316358',
  email: 'nitaenterprises03@gmail.com',
  addressLines: [
    'B/106 Gurukrupa Apartment,',
    'Thangewadi, Syndicate,',
    'Kalyan (West), Maharashtra, India.',
  ],
  fullAddress:
    'B/106 Gurukrupa Apartment, Thangewadi, Syndicate, Kalyan (West), Maharashtra, India.',
  mapsQuery:
    'B/106 Gurukrupa Apartment, Thangewadi, Syndicate, Kalyan West, Maharashtra, India',
  footerTagline: 'Powering Your Needs. Lighting Every Experience.',
} as const

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${BUSINESS_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'sound-rental',
    title: 'Sound System on Rent',
    shortDescription: 'Powerful sound for every occasion.',
    categoryLabel: 'Audio & Event Rentals',
    overview:
      'Complete sound system rental setups tailored for functions, gatherings, announcements, and community celebrations—including speakers, audio mixers, microphones, and stage lighting support.',
    benefits: [
      'Clean, balanced audio tailored to indoor or outdoor venues',
      'Includes speakers, mixers, microphones, and lighting options',
      'Coordinated delivery and setup support for your event schedule',
      'Direct consultation to match equipment to your crowd size',
    ],
    highlights: ['Speakers', 'Audio Mixer', 'Microphones', 'Stage Lighting'],
    ctaLabel: 'Enquire for Sound Rental',
  },
  {
    id: 'projector-rental',
    title: 'Projector & Screen on Rent',
    shortDescription: 'Big-screen experiences made easy.',
    categoryLabel: 'Visual & Presentation Rentals',
    overview:
      'Projector and large projection screen rental solutions designed to make business meetings, family celebrations, presentations, and group screenings clear and engaging.',
    benefits: [
      'Projector and projection screen paired for crisp viewing',
      'Suitable for presentations, functions, and special occasions',
      'Simple enquiry and setup guidance for your venue layout',
      'Can be combined with sound system rentals when needed',
    ],
    highlights: ['Projector Unit', 'Projection Screen', 'Event Display'],
    ctaLabel: 'Book Projector & Screen',
  },
  {
    id: 'electrical-repairs',
    title: 'Electrical Repairs',
    shortDescription: 'Reliable solutions for electrical problems.',
    categoryLabel: 'Electrical Services',
    overview:
      'Practical troubleshooting and electrical repair services for homes and everyday spaces, focused on resolving faults safely and restoring dependable power.',
    benefits: [
      'Systematic inspection of switches, outlets, and circuit issues',
      'Repair support for common household and everyday electrical faults',
      'Safety-conscious workmanship with proper tools and testing',
      'Direct communication with the service team from enquiry to fix',
    ],
    highlights: ['Fault Diagnosis', 'Circuit Repair', 'Maintenance Support'],
    ctaLabel: 'Get Electrical Assistance',
  },
  {
    id: 'house-wiring',
    title: 'House Wiring',
    shortDescription: 'Safe and professional wiring solutions.',
    categoryLabel: 'Electrical Services',
    overview:
      'Organized residential house wiring and rewiring solutions planned for everyday safety, neat routing, and reliable power distribution across rooms.',
    benefits: [
      'Structured layout planning for lighting, sockets, and appliances',
      'Neat, safety-focused routing for new or updated spaces',
      'Clear discussion of room-by-room electrical requirements',
      'Reliable support for ongoing electrical maintenance needs',
    ],
    highlights: ['New Wiring', 'Rewiring', 'Distribution Planning'],
    ctaLabel: 'Enquire for House Wiring',
  },
  {
    id: 'battery-servicing',
    title: 'Battery Servicing',
    shortDescription: 'Keep your power running efficiently.',
    categoryLabel: 'Power Backup Care',
    overview:
      'Routine battery servicing and maintenance support to help keep your backup battery performing reliably and prevent unexpected power interruptions.',
    benefits: [
      'Thorough checkup of battery condition and terminal connections',
      'Helps maintain steady backup performance and readiness',
      'Practical guidance on care and ongoing upkeep',
      'Convenient booking for home or local backup systems',
    ],
    highlights: ['Health Check', 'Terminal Care', 'Performance Upkeep'],
    ctaLabel: 'Book Battery Servicing',
  },
  {
    id: 'battery-inverter-installation',
    title: 'New Battery & Inverter Installation',
    shortDescription: 'Dependable backup power for your home.',
    categoryLabel: 'Power Backup Setup',
    overview:
      'Complete installation support for new home inverter and battery setups—helping you choose a suitable configuration and wiring it cleanly into your home electrical system.',
    benefits: [
      'Clean installation of new inverter and battery units',
      'Proper integration with your essential home power circuits',
      'Requirement discussion based on the appliances you want backed up',
      'Ongoing battery servicing available under the same roof',
    ],
    highlights: ['Inverter Setup', 'Battery Setup', 'Backup Integration'],
    ctaLabel: 'Enquire for Installation',
  },
]

export const WHY_CHOOSE_POINTS = [
  {
    title: 'Multiple Services Under One Roof',
    description:
      'Sound rentals, projector setups, electrical work, and power backup services from one dependable team.',
    iconKey: 'layers',
  },
  {
    title: 'Rental & Installation Solutions',
    description:
      'Both temporary event rentals and lasting home electrical or backup installations handled with care.',
    iconKey: 'sliders',
  },
  {
    title: 'Customer-Focused Service',
    description:
      'Recommendations tailored to your actual event or home requirement without unnecessary complexity.',
    iconKey: 'heart',
  },
  {
    title: 'Professional Approach',
    description:
      'Organized execution, neat electrical practices, and respectful coordination at your venue or home.',
    iconKey: 'shield',
  },
  {
    title: 'Reliable Support',
    description:
      'Direct access to Chandrakant Sonje and the Nita Enterprises team for clear answers and guidance.',
    iconKey: 'check',
  },
  {
    title: 'Convenient Enquiries',
    description:
      'Reach out instantly by phone, WhatsApp, email, or the quick online enquiry form in seconds.',
    iconKey: 'message',
  },
] as const

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Choose Your Service',
    description:
      'Browse our sound, projector, electrical, or battery and inverter services.',
  },
  {
    step: '02',
    title: 'Contact Our Team',
    description:
      'Call, message on WhatsApp, or submit the quick enquiry form with your service choice.',
  },
  {
    step: '03',
    title: 'Discuss Your Requirements',
    description:
      'Share your event date, venue details, or home electrical and backup needs.',
  },
  {
    step: '04',
    title: 'Get Your Service',
    description:
      'Receive dependable rental setup, electrical repair, wiring, or installation support.',
  },
] as const

export const FAQ_ITEMS = [
  {
    question: 'How can I book a sound system?',
    answer:
      'You can book a sound system by calling 9594986311 or 8591316358, messaging us on WhatsApp at 8591316358, or submitting the Contact Inquiry form with your event date and requirements.',
  },
  {
    question: 'Can I rent a projector and screen?',
    answer:
      'Yes. Nita Enterprises provides both projector and projection screen rentals for meetings, presentations, family gatherings, and special occasions. Contact us to discuss your venue and timing.',
  },
  {
    question: 'What types of electrical repairs are available?',
    answer:
      'We handle all types of general electrical repairs and maintenance-related issues for homes and everyday spaces, including fault troubleshooting, switches, outlets, and circuit-related work.',
  },
  {
    question: 'Do you provide house wiring services?',
    answer:
      'Yes. We provide safe and organized house wiring services, whether you need new wiring planned or existing residential wiring updated.',
  },
  {
    question: 'Do you provide battery servicing?',
    answer:
      'Yes. We offer battery servicing to help keep your backup power system running efficiently and check connections and upkeep needs.',
  },
  {
    question: 'Can I get a new inverter and battery installed?',
    answer:
      'Yes. We provide new battery and inverter installation services for dependable home backup power. Reach out to discuss what you need backed up.',
  },
  {
    question: 'How can I contact Nita Enterprises?',
    answer:
      'You can call 9594986311 or 8591316358, message on WhatsApp at 8591316358, email nitaenterprises03@gmail.com, or visit B/106 Gurukrupa Apartment, Thangewadi, Syndicate, Kalyan (West), Maharashtra, India.',
  },
] as const
