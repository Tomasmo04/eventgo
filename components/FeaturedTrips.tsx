'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CalendarX } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import type { Trip } from '@/lib/mockData'
import TripCard from '@/components/TripCard'

interface FeaturedTripsProps {
  trips: Trip[]
}

export default function FeaturedTrips({ trips }: FeaturedTripsProps) {
  const { user } = useAuth()
  const router = useRouter()

  const [bookedId, setBookedId] = useState<string | null>(null)
  const [bookingError, setBookingError] = useState('')
  const [localTrips, setLocalTrips] = useState<Trip[]>(trips)

  async function handleBook(trip: Trip) {
    // Si no está logueado → redirigir al login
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

    // Actualizar cupos localmente sin recargar página
    setLocalTrips((prev) =>
      prev.map((t) =>
        t.id === trip.id ? { ...t, availableSeats: t.availableSeats - 1 } : t
      )
    )
    setBookedId(trip.id)
  }

  if (localTrips.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
        <CalendarX className="w-12 h-12 text-zinc-700" />
        <p className="text-zinc-400 font-medium">Aún no hay viajes publicados.</p>
        <p className="text-zinc-600 text-sm max-w-xs">
          Sé el primero en publicar un viaje y conecta con pasajeros que van al mismo evento.
        </p>
        <Link
          href="/publicar"
          className="mt-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          Publicar un viaje
        </Link>
      </div>
    )
  }

  return (
    <div>
      {/* Feedback de reserva */}
      {bookedId && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium">
          ¡Reserva realizada! El conductor te contactará pronto. 🎉
        </div>
      )}
      {bookingError && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {bookingError}
        </div>
      )}

      {/* Grid de tarjetas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {localTrips.map((trip) => (
          <TripCard
            key={trip.id}
            trip={trip}
            onBook={bookedId === trip.id ? undefined : handleBook}
          />
        ))}
      </div>
    </div>
  )
}
