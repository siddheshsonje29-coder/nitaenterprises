import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO } from '@/data/business'
import { cn } from '@/lib/utils'
import { adminLogout, fetchAdminMe } from '@/services/quotationApi'

interface AdminLayoutProps {
  children: ReactNode
}

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Quotations', to: '/admin/quotations', icon: FileSpreadsheet },
  { label: 'Billing / Invoices', to: '/admin/billing', icon: ReceiptText },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
]

export function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [adminUser, setAdminUser] = useState<{
    name: string
    email: string
  } | null>(null)
  const [storageMode, setStorageMode] = useState<'mongo' | 'sqlite'>('sqlite')

  useEffect(() => {
    let active = true
    fetchAdminMe()
      .then((res) => {
        if (!active) return
        setAdminUser({ name: res.user.name, email: res.user.email })
        setStorageMode(res.storageMode)
        setChecking(false)
      })
      .catch(() => {
        if (!active) return
        navigate('/admin/login', { replace: true })
      })
    return () => {
      active = false
    }
  }, [navigate])

  async function handleLogout() {
    await adminLogout().catch(() => undefined)
    navigate('/admin/login', { replace: true })
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090D] text-white">
        <div className="flex items-center gap-3 text-sm text-[#B8BAC2]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5B82E]" />
          Verifying admin session...
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#08090D] text-white lg:flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#F5B82E]/20 bg-[#12141A] p-5 lg:flex print:hidden">
        <div>
          <Link to="/admin/dashboard" className="flex items-center gap-3">
            <img
              src={nitaLogoUrl}
              alt="Nita Enterprises logo"
              className="h-10 w-10 rounded-full border border-[#F5B82E]/60 object-cover"
            />
            <div>
              <span className="block font-[var(--font-display)] text-sm font-bold text-white">
                {BUSINESS_INFO.businessName}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#F5B82E]">
                <ShieldCheck className="h-3 w-3" />
                {storageMode === 'mongo' ? 'MongoDB Atlas' : 'Local SQLite'}
              </span>
            </div>
          </Link>

          <nav aria-label="Admin Sidebar" className="mt-8 space-y-1.5">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] font-semibold text-[#08090D] shadow-[0_6px_18px_-6px_rgba(245,184,46,0.5)]'
                        : 'text-[#B8BAC2] hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          {adminUser && (
            <div className="px-1 text-xs">
              <p className="font-semibold text-white">{adminUser.name}</p>
              <p className="truncate text-[#B8BAC2]">{adminUser.email}</p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#08090D] px-3 py-2 text-xs font-medium text-[#B8BAC2] hover:text-white"
            >
              View Public Website
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F5B82E]/35 bg-[#08090D] px-3 py-2 text-xs font-semibold text-[#F5B82E] hover:border-[#F5B82E] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="flex items-center justify-between border-b border-[#F5B82E]/20 bg-[#12141A] px-4 py-3 lg:hidden print:hidden">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <img
              src={nitaLogoUrl}
              alt="Nita Enterprises logo"
              className="h-9 w-9 rounded-full border border-[#F5B82E]/60 object-cover"
            />
            <span className="font-[var(--font-display)] text-sm font-bold text-white">
              {BUSINESS_INFO.businessName} Admin
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle admin menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#F5B82E]/35 bg-[#08090D] text-[#F5B82E]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-[#F5B82E]/20 bg-[#12141A] px-4 py-3 lg:hidden print:hidden">
            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold',
                        isActive
                          ? 'bg-[#F5B82E] text-[#08090D]'
                          : 'border border-white/10 bg-[#08090D] text-[#B8BAC2]',
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {item.label}
                  </NavLink>
                )
              })}
            </nav>
            <div className="mt-3 flex gap-2">
              <Link
                to="/"
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#08090D] py-2 text-xs text-[#B8BAC2]"
              >
                Public Site
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#F5B82E]/35 bg-[#08090D] py-2 text-xs font-semibold text-[#F5B82E]"
              >
                Logout
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  )
}
