'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarClock, Car, Inbox, Loader2, MapPin, Star, Users, AlertCircle } from 'lucide-react'

export interface HistoryTrip {
  id: string
  role: 'CONDUCTOR' | 'PASAJERO'
  eventName: string
  venue: string
  origin: string
  destination: string
  dateTime: string
  price: number
  status: 'PENDING' | 'COMPLETED'
  driver: { id: string; name: string; rating: number }
  passengerCount: number
  passengers: { id: string; name: string }[]
}

interface HistoryResponse {
  upcoming: HistoryTrip[]
  completed: HistoryTrip[]
}

interface TripHistoryProps {
  userId: string
  /** Se invoca al pulsar "Calificar Pasajeros" en un viaje completado como conductor. */
  onRatePassengers?: (trip: HistoryTrip) => void
}

type Tab = 'upcoming' | 'completed'

const TABS: { key: Tab; label: string }[] = [
  { key: 'upcoming', label: 'Próximos viajes' },
  { key: 'completed', label: 'Viajes completados' },
]

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// "15 Oct 2026, 18:30"
function formatDateTime(iso: string) {
  const d = new Date(iso)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`
}

export default function TripHistory({ userId, onRatePassengers }: TripHistoryProps) {
  const [tab, setTab] = useState<Tab>('upcoming')
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/trips/history?userId=${encodeURIComponent(userId)}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'No se pudo cargar el historial.')
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el historial.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  const trips = data?.[tab] ?? []

  return (
    <section className="w-full">
      {/* Tabs */}
      <div role="tablist" className="flex gap-1 p-1 mb-5 rounded-xl bg-zinc-900 border border-zinc-800">
        {TABS.map(({ key, label }) => {
          const active = tab === key
          const count = data?.[key].length
          return (
            <button
              key={key}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                active ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {label}
              {count !== undefined && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-violet-500/60' : 'bg-zinc-800'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-16 text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Cargando viajes…</span>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
          <p className="text-sm text-red-300">{error}</p>
          <button
            onClick={load}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-zinc-800 text-white hover:bg-zinc-700 transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && trips.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-zinc-400">
          <Inbox className="w-9 h-9 text-zinc-600" />
          <p className="text-sm">
            {tab === 'upcoming' ? 'No tienes viajes próximos.' : 'Aún no tienes viajes completados.'}
          </p>
        </div>
      )}

      {/* Cards */}
      {!loading && !error && trips.length > 0 && (
        <ul className="space-y-3">
          {trips.map((trip) => (
            <TripHistoryCard
              key={`${trip.role}-${trip.id}`}
              trip={trip}
              showRateButton={tab === 'completed' && trip.role === 'CONDUCTOR'}
              onRatePassengers={onRatePassengers}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function TripHistoryCard({
  trip,
  showRateButton,
  onRatePassengers,
}: {
  trip: HistoryTrip
  showRateButton: boolean
  onRatePassengers?: (trip: HistoryTrip) => void
}) {
  const isDriver = trip.role === 'CONDUCTOR'
  const completed = trip.status === 'COMPLETED'

  return (
    <li className="rounded-xl bg-zinc-900 border border-zinc-800 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-white truncate">{trip.eventName}</h3>
          <p className="flex items-center gap-1.5 mt-1 text-sm text-zinc-300">
            <MapPin className="w-4 h-4 shrink-0 text-violet-400" />
            <span className="truncate">
              {trip.origin} → {trip.destination}
            </span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              completed
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}
          >
            {completed ? 'Completado' : 'Pendiente'}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${
              isDriver
                ? 'bg-violet-500/10 text-violet-300 border-violet-500/30'
                : 'bg-sky-500/10 text-sky-300 border-sky-500/30'
            }`}
          >
            {isDriver ? <Car className="w-3 h-3" /> : <Users className="w-3 h-3" />}
            {isDriver ? 'Conductor' : 'Pasajero'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 text-sm text-zinc-400">
        <span className="flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4" />
          {formatDateTime(trip.dateTime)}
        </span>

        {isDriver ? (
          <span className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            {trip.passengerCount} {trip.passengerCount === 1 ? 'pasajero confirmado' : 'pasajeros confirmados'}
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            <Car className="w-4 h-4" />
            {trip.driver.name}
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {trip.driver.rating.toFixed(1)}
          </span>
        )}
      </div>

      {showRateButton && (
        <button
          onClick={() => onRatePassengers?.(trip)}
          disabled={trip.passengerCount === 0}
          className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Star className="w-4 h-4" />
          Calificar Pasajeros
        </button>
      )}
    </li>
  )
}
