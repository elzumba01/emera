import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, ExternalLink, Images, X } from 'lucide-react'
import Reveal from '../components/Reveal'
import { DRIVE_PHOTOS_LINK } from '../config'
import { DRIVE_PHOTOS, drivePhotoUrl } from '../data/photos'

const VISIBLE_COUNT = 12

export default function Gallery() {
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)

  const photos = showAll ? DRIVE_PHOTOS : DRIVE_PHOTOS.slice(0, VISIBLE_COUNT)

  const close = useCallback(() => setLightbox(null), [])
  const prev = useCallback(
    () => setLightbox((i) => (i === null ? null : (i - 1 + DRIVE_PHOTOS.length) % DRIVE_PHOTOS.length)),
    []
  )
  const next = useCallback(
    () => setLightbox((i) => (i === null ? null : (i + 1) % DRIVE_PHOTOS.length)),
    []
  )

  useEffect(() => {
    if (lightbox === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, close, prev, next])

  return (
    <section id="galeria" className="relative overflow-hidden py-20 md:py-32">
      <div className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-400">
            Galería
          </p>
          <h2 className="font-display mt-4 text-3xl font-bold text-emerald-50 sm:text-4xl md:text-5xl">
            Las <span className="text-emerald-gradient">piezas reales</span> que respaldan EMRA
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/60 sm:text-base">
            Fotografías de las esmeraldas físicas custodiadas en la bóveda de Stalburo en
            Paraguay. Lo que ves aquí es el activo real detrás de cada token.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {photos.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.06}>
              <motion.button
                onClick={() => setLightbox(i)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="group gold-border relative block w-full overflow-hidden rounded-2xl focus:outline-none"
                aria-label={`Ampliar foto ${p.name}`}
              >
                <img
                  src={drivePhotoUrl(p.id, 600)}
                  alt={`Esmeralda real del respaldo EMRA — ${p.name}`}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#04120c]/70 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                <div className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/80 text-emerald-950 opacity-0 transition-all duration-500 group-hover:opacity-100">
                  <Images className="h-4 w-4" />
                </div>
              </motion.button>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          {!showAll && DRIVE_PHOTOS.length > VISIBLE_COUNT && (
            <button
              onClick={() => setShowAll(true)}
              className="gold-border rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 px-7 py-3.5 text-sm font-bold text-emerald-950 transition-all duration-300 hover:scale-[1.03] glow-emerald"
            >
              Ver las {DRIVE_PHOTOS.length} fotos
            </button>
          )}
          <a
            href={DRIVE_PHOTOS_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 px-7 py-3.5 text-sm font-semibold text-emerald-100 transition-all duration-300 hover:bg-emerald-500/10"
          >
            <ExternalLink className="h-4 w-4 text-emerald-300" />
            Abrir carpeta en Google Drive
          </a>
        </Reveal>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020a06]/95 backdrop-blur-md"
            onClick={close}
          >
            <button
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-100 transition-colors hover:bg-emerald-500/30"
              onClick={close}
              aria-label="Cerrar"
            >
              <X className="h-5 w-5" />
            </button>
            <button
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-100 transition-colors hover:bg-emerald-500/30 sm:left-6"
              onClick={(e) => {
                e.stopPropagation()
                prev()
              }}
              aria-label="Anterior"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-100 transition-colors hover:bg-emerald-500/30 sm:right-6"
              onClick={(e) => {
                e.stopPropagation()
                next()
              }}
              aria-label="Siguiente"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            <motion.div
              key={lightbox}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="max-h-[85vh] max-w-[92vw]"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={drivePhotoUrl(DRIVE_PHOTOS[lightbox].id, 1600)}
                alt={`Esmeralda real — ${DRIVE_PHOTOS[lightbox].name}`}
                className="gold-border max-h-[80vh] w-auto rounded-2xl object-contain"
              />
              <p className="mt-4 text-center text-xs uppercase tracking-[0.3em] text-emerald-200/60">
                {lightbox + 1} / {DRIVE_PHOTOS.length} · Respaldo físico EMRA
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
