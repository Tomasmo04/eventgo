import { MapPin, Clock, Users, Star, DollarSign } from 'lucide-react'
import type { Trip } from '@/lib/mockData'

interface TripCardProps {
  trip: Trip
  onBook?: (trip: Trip) => void
}

const CATEGORY_STYLES: Record<string, string> = {
  Concierto: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Fútbol: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Festival: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  Cultural: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Teatro: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
}

export default function TripCard({ trip, onBook }: TripCardProps) {
  const seatsLeft = trip.availableSeats
  const isFull = seatsLeft === 0

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-zinc-900 border border-zinc-800 p-5 hover:border-zinc-600 transition-all duration-200">
      {/* Top row: category + date */}
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${CATEGORY_STYLES[trip.category] ?? CATEGORY_STYLES['Cultural']}`}
        >
          {trip.category}
        </span>
        <span className="text-xs text-zinc-500">
          {trip.day} {trip.date}
        </span>
      </div>

      {/* Event name */}
      <div>
        <h3 className="text-base font-semibold text-white leading-snug">{trip.eventName}</h3>
        <p className="text-sm text-zinc-500 mt-0.5">{trip.venue}</p>
      </div>

      {/* Details */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <MapPin className="w-4 h-4 text-zinc-600 flex-shrink-0" />
          <span>Sale desde: <span className="text-zinc-200">{trip.departureLocation}</span></span>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Clock className="w-4 h-4 text-zinc-600 flex-shrink-0" />
          <span>Hora de salida: <span className="text-zinc-200">{trip.departureTime}</span></span>
        </div>
      </div>

      {/* Notes */}
      {trip.notes && (
        <p className="text-xs text-zinc-500 bg-zinc-800 rounded-lg px-3 py-2 italic">
          "{trip.notes}"
        </p>
      )}

      {/* Footer: driver + price + book */}
      <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-3">
        {/* Driver info */}
        <div className="flex flex-col">
          <span className="text-sm font-medium text-white">{trip.driver.name}</span>
          <div className="flex items-center gap-1 mt-0.5">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span className="text-xs text-zinc-400">{trip.driver.rating} · {trip.driver.trips} viajes</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Price */}
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-base font-bold text-emerald-400">
                {trip.price.toLocaleString('es-CO')}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-zinc-500">
              <Users className="w-3 h-3" />
              <span>{seatsLeft} {seatsLeft === 1 ? 'cupo' : 'cupos'}</span>
            </div>
          </div>

          {/* Book button */}
          {onBook && (
            <button
              onClick={() => onBook(trip)}
              disabled={isFull}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isFull
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  : 'bg-violet-600 hover:bg-violet-500 text-white'
              }`}
            >
              {isFull ? 'Lleno' : 'Reservar'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
