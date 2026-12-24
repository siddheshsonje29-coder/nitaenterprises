import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  AudioLines,
  BatteryCharging,
  Cable,
  ChevronDown,
  Menu,
  MonitorPlay,
  Phone,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO, SERVICES, type ServiceId } from '@/data/business'
import { cn } from '@/lib/utils'

const SERVICE_MENU_CONFIG: Record<
  ServiceId,
  { href: string; icon: typeof AudioLines }
> = {
  'sound-rental': { href: '#sound-showcase', icon: AudioLines },
  'projector-rental': { href: '#projector-rental', icon: MonitorPlay },
  'electrical-repairs': { href: '#electrical-solutions', icon: Wrench },
  'house-wiring': { href: '#electrical-solutions', icon: Cable },
  'battery-servicing': { href: '#battery-inverter', icon: BatteryCharging },
  'battery-inverter-installation': { href: '#battery-inverter', icon: Zap },
}

const SIMPLE_NAV_LINKS = [
  { label: 'Gallery', href: '#gallery' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '#contact' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false)

  const dropdownRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setServicesOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setServicesOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const openServicesMenu = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    setServicesOpen(true)
  }

  const scheduleCloseServicesMenu = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setServicesOpen(false)
    }, 140)
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled
          ? 'border-b border-[#F5B82E]/20 bg-[#08090D]/95 backdrop-blur-sm shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
          : 'bg-gradient-to-b from-[#08090D]/90 to-transparent',
      )}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        {/* Brand Identity */}
        <a href="#hero" className="flex shrink-0 items-center gap-3 group">
          <img
            src={nitaLogoUrl}
            alt="Nita Enterprises circular logo"
            className="h-11 w-11 shrink-0 rounded-full border border-[#F5B82E]/50 object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="leading-tight">
            <span className="block whitespace-nowrap font-[var(--font-display)] text-base font-bold tracking-wide text-white sm:text-lg">
              {BUSINESS_INFO.businessName}
            </span>
            <span className="block whitespace-nowrap text-[10px] font-medium tracking-[0.14em] uppercase text-[#F5B82E] sm:text-[11px]">
              {BUSINESS_INFO.brandSubtitle}
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <div className="hidden items-center gap-1 lg:flex">
          <a
            href="#about"
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#B8BAC2] transition-colors hover:bg-white/5 hover:text-[#F5B82E]"
          >
            About
          </a>

          {/* Services Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={openServicesMenu}
            onMouseLeave={scheduleCloseServicesMenu}
          >
            <button
              type="button"
              onClick={() => setServicesOpen((prev) => !prev)}
              aria-expanded={servicesOpen}
              aria-haspopup="true"
              className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer',
                servicesOpen
                  ? 'bg-white/8 text-[#F5B82E]'
                  : 'text-[#B8BAC2] hover:bg-white/5 hover:text-[#F5B82E]',
              )}
            >
              Services
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  servicesOpen && 'rotate-180 text-[#F5B82E]',
                )}
              />
            </button>

            {servicesOpen && (
              <div
                onMouseEnter={openServicesMenu}
                onMouseLeave={scheduleCloseServicesMenu}
                className="absolute left-1/2 top-full mt-2 w-[540px] -translate-x-1/2 overflow-hidden rounded-2xl border border-[#F5B82E]/30 bg-[#0D0F15]/98 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
              >
                <div className="grid grid-cols-2 gap-1.5">
                  {SERVICES.map((service) => {
                    const cfg = SERVICE_MENU_CONFIG[service.id]
                    const Icon = cfg.icon
                    return (
                      <a
                        key={service.id}
                        href={cfg.href}
                        onClick={() => setServicesOpen(false)}
                        className="group/item flex items-start gap-3 rounded-xl border border-transparent p-2.5 transition-colors hover:border-[#F5B82E]/25 hover:bg-[#12141A]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F5B82E]/25 bg-[#F5B82E]/10 text-[#F5B82E] transition-colors group-hover/item:bg-[#F5B82E] group-hover/item:text-[#08090D]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold text-white group-hover/item:text-[#F5B82E]">
                            {service.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-[#B8BAC2]">
                            {service.shortDescription}
                          </span>
                        </div>
                      </a>
                    )
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5 px-1">
                  <a
                    href="#services"
                    onClick={() => setServicesOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#B8BAC2] hover:text-[#F5B82E]"
                  >
                    Explore All 6 Services
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                  <Link
                    to="/get-quotation"
                    onClick={() => setServicesOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5B82E] hover:underline"
                  >
                    Request Tailored Quotation
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Highlighted Smart Setup Pill */}
          <a
            href="#smart-experience"
            title="Plan Your Setup. Generate Your Enquiry."
            className="mx-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#F5B82E]/75 bg-[#F5B82E]/16 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#F5B82E] shadow-[0_0_20px_-4px_rgba(245,184,46,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#F5B82E] hover:text-[#08090D]"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            Plan Your Setup
          </a>

          {SIMPLE_NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#B8BAC2] transition-colors hover:bg-white/5 hover:text-[#F5B82E]"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <a
            href={BUSINESS_INFO.phones[0].href}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#F5B82E]/35 bg-[#12141A]/80 px-3.5 py-2 text-xs font-semibold text-[#F5B82E] transition-colors hover:border-[#F5B82E] hover:bg-[#F5B82E]/10"
          >
            <Phone className="h-3.5 w-3.5" />
            {BUSINESS_INFO.phones[0].display}
          </a>
          <Link
            to="/get-quotation"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-2 text-xs font-semibold text-[#08090D] shadow-[0_6px_20px_-6px_rgba(245,184,46,0.5)] transition-transform hover:-translate-y-0.5"
          >
            Get Quotation
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#F5B82E]/30 bg-[#12141A] text-white lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5 text-[#F5B82E]" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[82vh] overflow-y-auto border-t border-[#F5B82E]/15 bg-[#08090D]/98 px-4 pb-6 pt-3 backdrop-blur-sm lg:hidden">
          <a
            href="#smart-experience"
            onClick={() => setMobileOpen(false)}
            className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/70 bg-[#F5B82E]/15 px-4 py-3 text-center text-sm font-bold text-[#F5B82E] shadow-[0_0_20px_-6px_rgba(245,184,46,0.45)]"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            Plan Your Setup. Generate Your Enquiry.
          </a>

          {/* Mobile Services Accordion */}
          <div className="mb-2.5 overflow-hidden rounded-xl border border-[#F5B82E]/25 bg-[#12141A]">
            <button
              type="button"
              onClick={() => setMobileServicesOpen((prev) => !prev)}
              aria-expanded={mobileServicesOpen}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <span>All Services</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-[#F5B82E] transition-transform',
                  mobileServicesOpen && 'rotate-180',
                )}
              />
            </button>
            {mobileServicesOpen && (
              <div className="grid gap-1 border-t border-white/10 p-2">
                {SERVICES.map((service) => {
                  const cfg = SERVICE_MENU_CONFIG[service.id]
                  const Icon = cfg.icon
                  return (
                    <a
                      key={service.id}
                      href={cfg.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#B8BAC2] hover:bg-white/5 hover:text-[#F5B82E]"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#F5B82E]" />
                      <span>{service.title}</span>
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <a
              href="#about"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-white/5 bg-[#12141A] px-3.5 py-2.5 text-sm font-medium text-[#B8BAC2] transition-colors hover:border-[#F5B82E]/40 hover:text-[#F5B82E]"
            >
              About
            </a>
            {SIMPLE_NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-white/5 bg-[#12141A] px-3.5 py-2.5 text-sm font-medium text-[#B8BAC2] transition-colors hover:border-[#F5B82E]/40 hover:text-[#F5B82E]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={BUSINESS_INFO.phones[0].href}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/40 bg-[#12141A] px-4 py-2.5 text-sm font-medium text-[#F5B82E]"
            >
              <Phone className="h-4 w-4" />
              {BUSINESS_INFO.phones[0].display}
            </a>
            <Link
              to="/get-quotation"
              onClick={() => setMobileOpen(false)}
              className="flex flex-1 items-center justify-center rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-4 py-2.5 text-sm font-semibold text-[#08090D]"
            >
              Get Quotation
            </Link>
            <Link
              to="/track-quotation"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center rounded-xl border border-[#F5B82E]/35 bg-[#12141A] px-4 py-2.5 text-sm font-semibold text-[#F5B82E]"
            >
              Track Existing Quotation
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
