import { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, PhoneCall, Sparkles } from 'lucide-react'
import nitaLogoUrl from '@/assets/nita-logo.jpg'

const Logo3D = lazy(() =>
  import('@/components/3d/Logo3D').then((mod) => ({ default: mod.Logo3D })),
)

const WAVEFORM_BARS = [24, 46, 72, 92, 58, 84, 40, 68, 96, 54, 78, 36, 64, 88, 44, 70]

export function Hero() {
  return (
    <section
      id="hero"
      className="relative flex min-h-screen items-center overflow-hidden bg-[#08090D] pt-24 pb-16 sm:pt-28 lg:pb-20"
    >
      {/* Subtle Ambient Background Gradients & Circuit Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,184,46,0.14),transparent_52%),radial-gradient(ellipse_at_bottom_left,rgba(184,121,50,0.12),transparent_55%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid-circuit opacity-40" />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left Copy & Conversion CTAs */}
        <div className="lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F5B82E]/35 bg-[#12141A]/85 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5B82E]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Nita Enterprises • Kalyan (West)
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]"
          >
            Powering Every Moment.{' '}
            <span className="block gold-gradient-text">
              Lighting Every Experience.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-[#B8BAC2] sm:text-lg"
          >
            Your trusted destination for sound rentals, electrical solutions,
            projector rentals and power backup services.
          </motion.p>

          {/* Primary & Secondary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <a
              href="#services"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#D99526] px-6 py-3.5 text-sm font-semibold text-[#08090D] shadow-[0_10px_30px_-8px_rgba(245,184,46,0.55)] transition-all hover:-translate-y-0.5 hover:brightness-110 sm:text-base"
            >
              Explore Our Services
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#F5B82E]/45 bg-[#12141A]/85 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:border-[#F5B82E] hover:bg-[#F5B82E]/10 hover:text-[#F5B82E] sm:text-base"
            >
              <PhoneCall className="h-4 w-4 text-[#F5B82E]" />
              Contact Us
            </a>
          </motion.div>

          {/* Trust Line & Audio Waveform Accent */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.65, delay: 0.34 }}
            className="mt-10 flex flex-col gap-4 border-t border-[#F5B82E]/15 pt-6 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B8BAC2] sm:text-sm">
              Sound <span className="text-[#F5B82E]">|</span> Lighting{' '}
              <span className="text-[#F5B82E]">|</span> Electrical{' '}
              <span className="text-[#F5B82E]">|</span> Power Solutions
            </p>

            {/* Animated Audio Waveform */}
            <div
              aria-hidden="true"
              className="flex h-7 items-end gap-1"
            >
              {WAVEFORM_BARS.map((height, index) => (
                <span
                  key={index}
                  style={{
                    height: `${height}%`,
                    animationDelay: `${index * 90}ms`,
                  }}
                  className="animate-eq-bar w-1 rounded-full bg-gradient-to-t from-[#B87932] to-[#F5B82E]"
                />
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right 3D Animated Logo Showcase */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, delay: 0.12 }}
          className="relative lg:col-span-6"
        >
          <div className="relative mx-auto max-w-lg">
            {/* Subtle Glass Backdrop Ring */}
            <div className="pointer-events-none absolute inset-6 rounded-full border border-[#F5B82E]/15" />
            <Suspense
              fallback={
                <div className="flex h-[320px] items-center justify-center sm:h-[400px] lg:h-[470px]">
                  <img
                    src={nitaLogoUrl}
                    alt="Nita Enterprises circular emblem"
                    className="h-64 w-64 rounded-full border-2 border-[#F5B82E]/60 object-cover shadow-[0_0_50px_rgba(245,184,46,0.2)]"
                  />
                </div>
              }
            >
              <Logo3D />
            </Suspense>
            <p className="mt-1 text-center text-xs tracking-wider text-[#B8BAC2]/75">
              Move cursor over emblem to interact in 3D
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
