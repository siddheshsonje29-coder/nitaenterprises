import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Expand, Info, X } from 'lucide-react'
import soundImg from '@/assets/gallery/sound-systems.jpg'
import lightingImg from '@/assets/gallery/stage-lighting.jpg'
import projectorImg from '@/assets/gallery/projector-setup.jpg'
import electricalImg from '@/assets/gallery/electrical-work.jpg'
import batteryImg from '@/assets/gallery/battery-inverter.jpg'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { cn } from '@/lib/utils'

type GalleryCategory =
  | 'All'
  | 'Sound Systems'
  | 'Stage Lighting'
  | 'Projector Setup'
  | 'Electrical Work'
  | 'Battery & Inverter'

interface GalleryItem {
  id: string
  category: Exclude<GalleryCategory, 'All'>
  title: string
  caption: string
  image: string
  alt: string
}

const CATEGORIES: GalleryCategory[] = [
  'All',
  'Sound Systems',
  'Stage Lighting',
  'Projector Setup',
  'Electrical Work',
  'Battery & Inverter',
]

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'sound-1',
    category: 'Sound Systems',
    title: 'Audio Speakers, Mixer & Microphones',
    caption: 'Illustrative visual representing our event sound rental setup.',
    image: soundImg,
    alt: 'Illustrative dark and gold visual of black sound speakers, mixer console, and microphones',
  },
  {
    id: 'lighting-1',
    category: 'Stage Lighting',
    title: 'Stage Truss & Warm Beam Lighting',
    caption: 'Illustrative visual representing atmospheric stage lighting setups.',
    image: lightingImg,
    alt: 'Illustrative visual of stage lighting truss with warm golden spotlight beams',
  },
  {
    id: 'projector-1',
    category: 'Projector Setup',
    title: 'Auditorium Projector & Screen Display',
    caption: 'Illustrative visual representing projector and screen rental arrangements.',
    image: projectorImg,
    alt: 'Illustrative visual of a dark auditorium projector projecting onto a large screen',
  },
  {
    id: 'electrical-1',
    category: 'Electrical Work',
    title: 'Residential Distribution & House Wiring',
    caption: 'Illustrative visual representing organized electrical repair and wiring practices.',
    image: electricalImg,
    alt: 'Illustrative visual of electrical distribution switches, copper wiring, and insulated tools',
  },
  {
    id: 'battery-1',
    category: 'Battery & Inverter',
    title: 'Home Inverter & Backup Battery System',
    caption: 'Illustrative visual representing home power backup installation and battery care.',
    image: batteryImg,
    alt: 'Illustrative visual of a matte black home inverter unit and backup battery',
  },
]

export function Gallery() {
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>('All')
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null)

  const filteredItems =
    selectedCategory === 'All'
      ? GALLERY_ITEMS
      : GALLERY_ITEMS.filter((item) => item.category === selectedCategory)

  useEffect(() => {
    if (!lightboxItem) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxItem(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxItem])

  return (
    <section id="gallery" className="relative bg-[#08090D] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Service Showcase"
          title="Our Work & Equipment Visuals"
          subtitle="Explore visual previews across our five core service areas."
        />

        {/* Clear Illustrative Note */}
        <div className="mx-auto mt-6 flex max-w-2xl items-center justify-center gap-2 rounded-2xl border border-[#F5B82E]/20 bg-[#12141A]/80 px-4 py-2.5 text-center text-xs text-[#B8BAC2]">
          <Info className="h-4 w-4 shrink-0 text-[#F5B82E]" />
          <span>
            Note: The visuals below are illustrative service previews and are not
            represented as past customer project photos.
          </span>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter gallery by category"
          className="mt-9 flex flex-wrap items-center justify-center gap-2.5"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm',
                  active
                    ? 'bg-gradient-to-r from-[#F5B82E] to-[#D99526] text-[#08090D] shadow-[0_6px_20px_-6px_rgba(245,184,46,0.55)]'
                    : 'border border-[#F5B82E]/20 bg-[#12141A] text-[#B8BAC2] hover:border-[#F5B82E]/50 hover:text-white',
                )}
              >
                {category}
              </button>
            )
          })}
        </div>

        {/* Gallery Grid */}
        <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="group relative overflow-hidden rounded-3xl border border-[#F5B82E]/20 bg-[#12141A] gold-border-hover"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  aria-label={`Open preview of ${item.title}`}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="relative aspect-video overflow-hidden bg-[#08090D]">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08090D] via-transparent to-transparent opacity-80" />

                    {/* Category & Illustrative Badge */}
                    <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                      <span className="rounded-full border border-[#F5B82E]/40 bg-[#08090D]/85 px-3 py-1 text-[11px] font-semibold text-[#F5B82E] backdrop-blur-sm">
                        {item.category}
                      </span>
                    </div>

                    <div className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#08090D]/80 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <Expand className="h-4 w-4 text-[#F5B82E]" />
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-white group-hover:text-[#F5B82E] transition-colors">
                        {item.title}
                      </h3>
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-[#B8BAC2]/75">
                        Illustrative
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#B8BAC2]">
                      {item.caption}
                    </p>
                  </div>
                </button>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
            onClick={() => setLightboxItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-[#F5B82E]/35 bg-[#12141A]"
            >
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close lightbox preview"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#08090D]/85 text-white transition-colors hover:border-[#F5B82E] hover:text-[#F5B82E]"
              >
                <X className="h-5 w-5" />
              </button>

              <img
                src={lightboxItem.image}
                alt={lightboxItem.alt}
                className="max-h-[72vh] w-full object-cover"
              />
              <div className="flex flex-col gap-1 border-t border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B82E]">
                    {lightboxItem.category} • Illustrative Visual
                  </span>
                  <h4 className="mt-0.5 text-lg font-bold text-white">
                    {lightboxItem.title}
                  </h4>
                </div>
                <p className="text-xs text-[#B8BAC2]">{lightboxItem.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
