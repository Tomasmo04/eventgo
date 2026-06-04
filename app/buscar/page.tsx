'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, MapPin, SlidersHorizontal, Loader2 } from 'lucide-react'
import type { Trip } from '@/lib/mockData'
import { useAuth } from '@/lib/auth-context'
import TripCard from '@/components/TripCard'

const CATEGORIES = ['Todos', 'Concierto', 'Fútbol', 'Festival', 'Cultural', 'Teatro']

export default function BuscarPage() {
  const { user } = useAuth()
  const router = useRouter()

  const [trips, setTrips] = useState<Trip[]>([])
  const [fetchLoading, setFetchLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  const [eventQuery, setEventQuery] = useState('')
  const [locationQuery, setLocationQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Todos')
  const [bookedId, setBookedId] = useState<string | null>(null)
  const [bookingError, setBookingError] = useState('')

  // Cargar viajes desde la API al montar
  useEffect(() => {
    fetch('/api/trips')
      .then((r) => {
        if (!r.ok) throw new Error('Error al cargar viajes')
        return r.json()
      })
      .then((data) => {
        setTrips(data.trips ?? [])
        setFetchLoading(false)
      })
      .catch(() => {
        setFetchError('No se pudieron cargar los viajes. Intenta de nuevo.')
        setFetchLoading(false)
      })
  }, [])

  const filtered = useMemo(() => {
    return trips.filter((trip) => {
      const matchEvent =
        eventQuery === '' ||
        trip.eventName.toLowerCase().includes(eventQuery.toLowerCase())
      const matchLocation =
        locationQuery === '' ||
        trip.departureLocation.toLowerCase().includes(locationQuery.toLowerCase())
      const matchCategory =
        selectedCategory === 'Todos' || trip.category === selectedCategory
      return matchEvent && matchLocation && matchCategory
    })
  }, [trips, eventQuery, locationQuery, selectedCategory])

  async function handleBook(trip: Trip) {
    if (!user) {
      router.push('/auth/login')
      return
    }
    setBookingError('')

    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tripId: trip.id, passengerId: user.id }),
    })

    const data = await res.json()

    if (!res.ok) {
      setBookingError(data.error ?? 'No se pudo completar la reserva.')
      return
    }

    // Actualizar cupos en el estado local sin recargar
    setTrips((prev) =>
      prev.map((t) =>
        t.id === trip.id ? { ...t, availableSeats: t.availableSeats - 1 } : t
      )
    )
    setBookedId(trip.id)
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-10">
      <h1 className="text-2xl font-bold text-white mb-1">Buscar viaje</h1>
      <p className="text-zinc-400 text-sm mb-6">Encuentra conductores que van a tu mismo evento</p>

      {/* Filters */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={eventQuery}
            onChange={(e) => setEventQuery(e.target.value)}
            placeholder="Nombre del evento (ej: Feid, Nacional...)"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
          />
        </div>

        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Punto de salida (ej: Poblado, Laureles...)"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal className="w-4 h-4 text-zinc-500 shrink-0" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                selectedCategory === cat
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {fetchLoading && (
        <div className="flex items-center justify-center py-20 gap-3 text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Cargando viajes disponibles...</span>
        </div>
      )}

      {/* Error state */}
      {fetchError && (
        <div className="py-6 text-center text-red-400 text-sm">{fetchError}</div>
      )}

      {/* Results */}
      {!fetchLoading && !fetchError && (
        <>
          <p className="text-xs text-zinc-500 mb-4">
            {filtered.length} {filtered.length === 1 ? 'viaje encontrado' : 'viajes encontrados'}
          </p>

          {bookedId && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
              ¡Reserva realizada! El conductor te contactará pronto. 🎉
            </div>
          )}

          {bookingError && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {bookingError}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="text-center py-20 text-zinc-500">
              <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No encontramos viajes con esos filtros.</p>
              <p className="text-sm mt-1">Intenta con otro evento o punto de salida.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filtered.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onBook={bookedId === trip.id ? undefined : handleBook}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
