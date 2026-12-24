import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO, SERVICES } from '@/data/business'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {

  return (
    <footer className="border-t border-[#F5B82E]/20 bg-[#08090D] pt-16 pb-24 md:pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <a href="#hero" className="inline-flex items-center gap-3">
              <img
                src={nitaLogoUrl}
                alt="Nita Enterprises logo"
                className="h-12 w-12 rounded-full border border-[#F5B82E]/50 object-cover"
              />
              <div>
                <span className="block font-[var(--font-display)] text-lg font-bold text-white">
                  {BUSINESS_INFO.businessName}
                </span>
                <span className="block text-xs uppercase tracking-[0.14em] text-[#F5B82E]">
                  {BUSINESS_INFO.brandSubtitle}
                </span>
              </div>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#B8BAC2]">
              Sound system and projector rentals, electrical repairs, house
              wiring, battery servicing, and inverter installation in Kalyan (West).
            </p>
            <p className="mt-4 text-sm font-semibold text-[#F5B82E]">
              {BUSINESS_INFO.footerTagline}
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B8BAC2]">
              {[
                { label: 'Home', href: '#hero' },
                { label: 'About Us', href: '#about' },
                { label: 'Our Services', href: '#services' },
                { label: 'Gallery', href: '#gallery' },
                { label: 'FAQ', href: '#faq' },
                { label: 'Contact', href: '#contact' },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-[#F5B82E]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/get-quotation" className="text-[#F5B82E] hover:underline">
                  Get Quotation
                </Link>
              </li>
              <li>
                <Link to="/track-quotation" className="hover:text-[#F5B82E]">
                  Track Quotation
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#F5B82E]">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Service Links */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#B8BAC2]">
              {SERVICES.map((service) => (
                <li key={service.id}>
                  <a
                    href="#services"
                    className="transition-colors hover:text-[#F5B82E]"
                  >
                    {service.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]">
              Contact Details
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#B8BAC2]">
              <li className="text-white font-medium">
                Owner: {BUSINESS_INFO.owner}
              </li>
              {BUSINESS_INFO.phones.map((phone) => (
                <li key={phone.display}>
                  <a
                    href={phone.href}
                    className="inline-flex items-center gap-2 transition-colors hover:text-[#F5B82E]"
                  >
                    <Phone className="h-4 w-4 text-[#F5B82E]" />
                    {phone.display}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="inline-flex items-center gap-2 break-all transition-colors hover:text-[#F5B82E]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#F5B82E]" />
                  {BUSINESS_INFO.email}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B82E]" />
                <span>{BUSINESS_INFO.fullAddress}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#B8BAC2] sm:flex-row">
          <p>
            © {CURRENT_YEAR} {BUSINESS_INFO.businessName}. All rights reserved.
          </p>
          <p>{BUSINESS_INFO.footerTagline}</p>
        </div>
      </div>
    </footer>
  )
}
