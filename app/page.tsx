import SearchHero from '@/components/SearchHero'
import Link from 'next/link'

const FEATURED_EVENTS = [
  {
    id: 1,
    name: 'Concierto de Feid',
    venue: 'Estadio Atanasio Girardot',
    date: '18 Abr 2026',
    day: 'Sábado',
    drivers: 12,
    category: 'Concierto',
    color: 'violet',
  },
  {
    id: 2,
    name: 'Partido Nacional vs DIM',
    venue: 'Estadio Atanasio Girardot',
    date: '25 Abr 2026',
    day: 'Sábado',
    drivers: 8,
    category: 'Fútbol',
    color: 'emerald',
  },
  {
    id: 3,
    name: 'Festival Estéreo Picnic',
    venue: 'Parque Norte, Medellín',
    date: '2 May 2026',
    day: 'Sábado',
    drivers: 21,
    category: 'Festival',
    color: 'pink',
  },
  {
    id: 4,
    name: 'Feria de las Flores',
    venue: 'Centro de Medellín',
    date: '10 Ago 2026',
    day: 'Domingo',
    drivers: 5,
    category: 'Cultural',
    color: 'amber',
  },
]

const CATEGORY_STYLES: Record<string, string> = {
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  pink: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
}

const DRIVER_DOT: Record<string, string> = {
  violet: 'bg-violet-500',
  emerald: 'bg-emerald-500',
  pink: 'bg-pink-500',
  amber: 'bg-amber-500',
}

export default function HomePage() {
  return (
    <>
      {/* ── HERO SECTION ── */}
      <section className="relative overflow-hidden bg-zinc-950">
        {/* Gradient blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-32 w-96 h-96 rounded-full bg-violet-700/20 blur-3xl" />
          <div className="absolute top-20 right-0 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 pt-20 pb-24 sm:pt-28 sm:pb-32">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 mb-6">
            <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            <span className="text-xs font-medium text-violet-300">Carpooling para Medellín</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight text-white max-w-3xl">
            Llega a tu evento favorito{' '}
            <span className="text-violet-400">compartiendo el viaje</span>
          </h1>

          <p className="mt-5 text-lg text-zinc-400 max-w-xl leading-relaxed">
            Conectamos conductores y pasajeros que van al mismo concierto, partido o festival.
            Más barato, más seguro, más chevere.
          </p>

          {/* Search box */}
          <div className="mt-10">
            <SearchHero />
          </div>

          {/* Stats row */}
          <div className="mt-12 flex flex-wrap gap-6 sm:gap-10">
            {[
              { value: '1.200+', label: 'Viajes realizados' },
              { value: '340+', label: 'Conductores activos' },
              { value: '50+', label: 'Eventos cubiertos' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-zinc-500 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED EVENTS ── */}
      <section className="bg-zinc-900/50 py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Eventos Destacados</h2>
              <p className="text-zinc-400 text-sm mt-1">Viajes disponibles para los próximos eventos</p>
            </div>
            <Link
              href="/eventos"
              className="text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors hidden sm:block"
            >
              Ver todos →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_EVENTS.map((event) => (
              <Link
                key={event.id}
                href={`/eventos/${event.id}`}
                className="group flex flex-col gap-4 rounded-2xl bg-zinc-900 border border-zinc-800 p-5 hover:border-zinc-600 hover:bg-zinc-800/80 transition-all duration-200"
              >
                {/* Category badge */}
                <span
                  className={`self-start text-xs font-semibold px-2.5 py-1 rounded-full border ${CATEGORY_STYLES[event.color]}`}
                >
                  {event.category}
                </span>

                {/* Event info */}
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-white leading-snug group-hover:text-violet-300 transition-colors">
                    {event.name}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-500 line-clamp-1">{event.venue}</p>
                </div>

                {/* Date + drivers */}
                <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                  <div>
                    <p className="text-xs text-zinc-500">{event.day}</p>
                    <p className="text-sm font-medium text-zinc-300">{event.date}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${DRIVER_DOT[event.color]}`} />
                    <span className="text-sm font-semibold text-white">{event.drivers}</span>
                    <span className="text-xs text-zinc-500">conductores</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 sm:hidden text-center">
            <Link
              href="/eventos"
              className="text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors"
            >
              Ver todos los eventos →
            </Link>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="bg-zinc-950 py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-12">
            ¿Cómo funciona?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Busca tu evento',
                desc: 'Escribe el nombre del concierto, partido o festival al que vas.',
              },
              {
                step: '02',
                title: 'Elige un conductor',
                desc: 'Revisa perfiles, rutas y precios. Escoge el que mejor se ajuste a ti.',
              },
              {
                step: '03',
                title: '¡Disfruta el viaje!',
                desc: 'Coordina el punto de encuentro y llega al evento sin estrés.',
              },
            ].map((item) => (
              <div key={item.step} className="flex flex-col items-center text-center gap-4">
                <span className="text-4xl font-black text-violet-500/30">{item.step}</span>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-zinc-900/50 py-16 px-4">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            ¿Tienes carro y vas a un evento?
          </h2>
          <p className="mt-3 text-zinc-400 text-base">
            Publica tu viaje, lleva pasajeros y comparte los gastos. Ganas plata haciendo lo que ya ibas a hacer.
          </p>
          <Link
            href="/publicar"
            className="mt-8 inline-block px-8 py-4 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-colors text-base"
          >
            Publicar mi viaje
          </Link>
        </div>
      </section>
    </>
  )
}
