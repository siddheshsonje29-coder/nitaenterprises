import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { type ServiceId } from '@/data/business'
import { Navbar } from '@/components/Navbar'
import { Hero } from '@/components/Hero'
import { About } from '@/components/About'
import { Services } from '@/components/Services'
import { SoundShowcase } from '@/components/SoundShowcase'
import { ProjectorSection } from '@/components/ProjectorSection'
import { ElectricalSection } from '@/components/ElectricalSection'
import { BatterySection } from '@/components/BatterySection'
import { NitaSmartExperience } from '@/components/smart-experience/NitaSmartExperience'
import { WhyChooseUs } from '@/components/WhyChooseUs'
import { Gallery } from '@/components/Gallery'
import { HowItWorks } from '@/components/HowItWorks'
import { Testimonials } from '@/components/Testimonials'
import { FAQ } from '@/components/FAQ'
import { Contact } from '@/components/Contact'
import { Footer } from '@/components/Footer'
import { FloatingActions } from '@/components/FloatingActions'

const GetQuotationPage = lazy(() =>
  import('@/pages/GetQuotationPage').then((m) => ({
    default: m.GetQuotationPage,
  })),
)
const TrackQuotationPage = lazy(() =>
  import('@/pages/TrackQuotationPage').then((m) => ({
    default: m.TrackQuotationPage,
  })),
)
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
)
const AdminQuotationsPage = lazy(() =>
  import('@/pages/admin/AdminQuotationsPage').then((m) => ({
    default: m.AdminQuotationsPage,
  })),
)
const AdminQuotationEditorPage = lazy(() =>
  import('@/pages/admin/AdminQuotationEditorPage').then((m) => ({
    default: m.AdminQuotationEditorPage,
  })),
)
const BillingDashboardPage = lazy(() =>
  import('@/pages/admin/billing/BillingDashboardPage').then((m) => ({
    default: m.BillingDashboardPage,
  })),
)
const BillFormPage = lazy(() =>
  import('@/pages/admin/billing/BillFormPage').then((m) => ({
    default: m.BillFormPage,
  })),
)
const BillDetailPage = lazy(() =>
  import('@/pages/admin/billing/BillDetailPage').then((m) => ({
    default: m.BillDetailPage,
  })),
)
const CustomersPage = lazy(() =>
  import('@/pages/admin/CustomersPage').then((m) => ({
    default: m.CustomersPage,
  })),
)
const SettingsPage = lazy(() =>
  import('@/pages/admin/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
)

function HomePage() {
  const [selectedServiceId, setSelectedServiceId] = useState<string>('')

  useEffect(() => {
    const onAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]')
      if (!target) return
      const href = target.getAttribute('href')
      if (!href || href === '#') return
      const dest = document.querySelector(href)
      if (dest) {
        e.preventDefault()
        dest.scrollIntoView({ behavior: 'smooth' })
      }
    }
    document.addEventListener('click', onAnchorClick)
    return () => document.removeEventListener('click', onAnchorClick)
  }, [])

  function handleEnquire(serviceId: ServiceId) {
    setSelectedServiceId(serviceId)
    const contactEl = document.getElementById('contact')
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-[#08090D] text-white">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Services onSelectServiceForEnquiry={handleEnquire} />
        <SoundShowcase onEnquire={handleEnquire} />
        <ProjectorSection onEnquire={handleEnquire} />
        <ElectricalSection onEnquire={handleEnquire} />
        <BatterySection onEnquire={handleEnquire} />
        <NitaSmartExperience />
        <WhyChooseUs />
        <Gallery />
        <HowItWorks />
        <Testimonials />
        <FAQ />
        <Contact
          selectedServiceId={selectedServiceId}
          onServiceChange={setSelectedServiceId}
        />
      </main>
      <Footer />
      <FloatingActions />
    </div>
  )
}

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08090D] text-sm text-[#B8BAC2]">
      Loading...
    </div>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/get-quotation" element={<GetQuotationPage />} />
          <Route path="/track-quotation" element={<TrackQuotationPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/quotations" element={<AdminQuotationsPage />} />
          <Route
            path="/admin/quotations/:id"
            element={<AdminQuotationEditorPage />}
          />
          <Route path="/admin/billing" element={<BillingDashboardPage />} />
          <Route path="/admin/billing/create" element={<BillFormPage />} />
          <Route path="/admin/billing/:id" element={<BillDetailPage />} />
          <Route path="/admin/billing/:id/edit" element={<BillFormPage />} />
          <Route path="/admin/customers" element={<CustomersPage />} />
          <Route path="/admin/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </MotionConfig>
  )
}

export default App
