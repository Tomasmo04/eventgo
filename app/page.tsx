import Link from 'next/link'
import SearchHero from '@/components/SearchHero'
import FeaturedTrips from '@/components/FeaturedTrips'
import { prisma } from '@/lib/prisma'
import type { Trip } from '@/lib/mockData'

export const dynamic = 'force-dynamic'

// Convierte un registro de Prisma al formato que espera TripCard
function formatTrip(t: {
  id: string
  eventName: string
  venue: string
  date: Date
  departureLocation: string
  departureTime: string
  availableSeats: number
  totalSeats: number
  price: number
  category: string
  notes: string | null
  driver: { name: string; phone: string; rating: number }
  _count: { bookings: number }
}): Trip {
  const d = new Date(t.date)
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

  return {
    id: t.id,
    eventName: t.eventName,
    venue: t.venue,
    date: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
    day: days[d.getDay()],
    departureLocation: t.departureLocation,
    departureTime: t.departureTime,
    price: t.price,
    availableSeats: t.availableSeats,
    totalSeats: t.totalSeats,
    category: t.category as Trip['category'],
    notes: t.notes ?? undefined,
    driver: {
      name: t.driver.name,
      phone: t.driver.phone,
      rating: t.driver.rating,
      trips: t._count.bookings,
    },
  }
}

// Server Component — consulta Prisma directamente, sin fetch intermedio
export default async function HomePage() {
  const rawTrips = await prisma.trip.findMany({
    take: 4,
    orderBy: { date: 'asc' },
    include: {
      driver: { select: { name: true, phone: true, rating: true } },
      _count: { select: { bookings: true } },
    },
  })

  const featuredTrips = rawTrips.map(formatTrip)

  return (
    <>
      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-zinc-950">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-32 w-96 h-96 rounded-full bg-violet-700/20 blur-3xl" />
          <div className="absolute top-20 right-0 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 mb-6">
            <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            <span className="text-xs font-medium text-violet-300">Carpooling para Medellín</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight text-white max-w-3xl">
            Llega a tu evento favorito{' '}
            <span className="text-violet-400">compartiendo el viaje</span>
          </h1>

          <p className="mt-5 text-lg text-zinc-400 max-w-xl leading-relaxed">
            Conectamos conductores y pasajeros que van al mismo concierto, partido o festival.
            Más barato, más seguro, más chevere.
          </p>

          <div className="mt-10">
            <SearchHero />
          </div>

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

      {/* ── VIAJES DESTACADOS (datos reales) ── */}
      <section className="bg-zinc-900/50 py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">Viajes Disponibles</h2>
              <p className="text-zinc-400 text-sm mt-1">
                Los próximos {featuredTrips.length > 0 ? featuredTrips.length : ''} viajes publicados en la plataforma
              </p>
            </div>
            {featuredTrips.length > 0 && (
              <Link
                href="/buscar"
                className="text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors hidden sm:block"
              >
                Ver todos →
              </Link>
            )}
          </div>

          {/* FeaturedTrips es Client Component — maneja reservas con auth */}
          <FeaturedTrips trips={featuredTrips} />

          {featuredTrips.length > 0 && (
            <div className="mt-6 sm:hidden text-center">
              <Link
                href="/buscar"
                className="text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors"
              >
                Ver todos los viajes →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ── */}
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
