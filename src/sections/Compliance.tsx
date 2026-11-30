import { motion } from 'framer-motion'
import { ShieldCheck, FileBadge, Landmark } from 'lucide-react'
import Reveal from '../components/Reveal'
import { SEPRELAD_ID } from '../config'

export default function Compliance() {
  return (
    <section id="cumplimiento" className="relative overflow-hidden py-20 md:py-32">
      <div className="pointer-events-none absolute -right-40 top-1/4 h-96 w-96 rounded-full bg-[#d4af37]/10 blur-[120px]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Texto */}
          <div>
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-400">
                Cumplimiento
              </p>
              <h2 className="font-display mt-4 text-3xl font-bold leading-tight text-emerald-50 sm:text-4xl md:text-5xl">
                Registrados ante la <span className="text-gold-gradient">SEPRELAD</span>
              </h2>
              <p className="mt-5 leading-relaxed text-emerald-100/70">
                Operamos con total transparencia regulatoria en Paraguay. Contamos con la
                aceptación oficial de inscripción en el{' '}
                <strong className="text-emerald-300">Registro de Sujeto Obligado</strong> de la
                Secretaría de Prevención de Lavado de Dinero o Bienes (SEPRELAD), dependiente de
                la Presidencia de la República del Paraguay.
              </p>
            </Reveal>

            <div className="mt-8 space-y-4">
              {[
                {
                  icon: FileBadge,
                  title: `ID de registro N° ${SEPRELAD_ID}`,
                  text: 'Identificación oficial otorgada en el Registro UIF-SEPRELAD como Sujeto Obligado.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Prevención de lavado de activos',
                  text: 'Cumplimiento de la normativa paraguaya de prevención de lavado de dinero o bienes (Resolución N° 218/11).',
                },
                {
                  icon: Landmark,
                  title: 'Respaldo institucional',
                  text: 'Un marco de cumplimiento que protege a los holders del token EMRA y da trazabilidad al proyecto.',
                },
              ].map((f, i) => (
                <Reveal key={f.title} delay={0.08 * i}>
                  <motion.div
                    whileHover={{ x: 6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                    className="glass-panel flex gap-4 rounded-2xl p-5"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-emerald-50">{f.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/60">{f.text}</p>
                    </div>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Documento SEPRELAD */}
          <Reveal delay={0.15}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="gold-border relative mx-auto max-w-sm overflow-hidden rounded-2xl bg-white/95 glow-gold"
            >
              <img
                src="/assets/seprelad.jpeg"
                alt={`Aceptación de inscripción en el Registro de Sujeto Obligado — SEPRELAD, ID ${SEPRELAD_ID}`}
                className="w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04120c]/95 via-[#04120c]/70 to-transparent p-5 pt-14">
                <p className="font-display text-sm font-bold tracking-widest text-gold-gradient">
                  SUJETO OBLIGADO · SEPRELAD
                </p>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Aceptación de registro · ID N° {SEPRELAD_ID} · Paraguay
                </p>
              </div>
              <span className="absolute right-4 top-4 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-950 shadow-lg">
                ID {SEPRELAD_ID}
              </span>
            </motion.div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
