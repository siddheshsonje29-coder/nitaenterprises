import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, Lock, ShieldCheck } from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'
import { BUSINESS_INFO } from '@/data/business'
import { adminLogin } from '@/services/quotationApi'
import { Button } from '@/components/ui/Button'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    setLoading(true)
    try {
      await adminLogin(email, password)
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-3xl border border-[#F5B82E]/30 bg-[#12141A] p-7 sm:p-9 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
        <div className="flex flex-col items-center text-center">
          <img
            src={nitaLogoUrl}
            alt="Nita Enterprises logo"
            className="h-16 w-16 rounded-full border-2 border-[#F5B82E]/70 object-cover"
          />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#F5B82E]/30 bg-[#F5B82E]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5B82E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Protected Admin Portal
          </div>
          <h1 className="mt-3 text-2xl font-bold text-white">
            {BUSINESS_INFO.businessName}
          </h1>
          <p className="mt-1 text-xs text-[#B8BAC2]">
            Sign in to manage customer quotation requests and PDF quotes.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nitaenterprises03@gmail.com"
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#B8BAC2]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-xl border border-white/12 bg-[#08090D] px-3.5 py-3 text-sm text-white placeholder:text-[#B8BAC2]/45 focus:border-[#F5B82E] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Sign In to Dashboard
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-[#B8BAC2] hover:text-[#F5B82E]">
            ← Return to Nita Enterprises Website
          </Link>
        </div>
      </div>
    </div>
  )
}
