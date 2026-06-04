'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  DollarSign,
  FileText,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

const EVENTS = [
  'Concierto de Feid',
  'Partido Nacional vs DIM',
  'Festival Estéreo Picnic',
  'Feria de las Flores',
  'Otro evento...',
]

interface TripForm {
  eventName: string
  customEvent: string
  venue: string
  date: string
  departureLocation: string
  departureTime: string
  availableSeats: string
  price: string
  notes: string
}

export default function PublicarPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [submitted, setSubmitted] = useState(false)

  const [form, setForm] = useState<TripForm>({
    eventName: '',
    customEvent: '',
    venue: '',
    date: '',
    departureLocation: '',
    departureTime: '',
    availableSeats: '3',
    price: '',
    notes: '',
  })

  function update(field: keyof TripForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) {
      router.push('/auth/login')
      return
    }

    const res = await fetch('/api/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, driverId: user.id }),
    })

    if (!res.ok) {
      const data = await res.json()
      alert(data.error ?? 'Error al publicar el viaje.')
      return
    }

    setSubmitted(true)
  }

  if (!user) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-20 text-center">
        <div className="max-w-xs">
          <Lock className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Inicia sesión primero</h2>
          <p className="text-zinc-400 text-sm mb-6">
            Necesitas una cuenta para publicar viajes.
          </p>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-colors"
          >
            Iniciar sesión
          </Link>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-20 text-center">
        <div className="max-w-xs">
          <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">¡Viaje publicado!</h2>
          <p className="text-zinc-400 text-sm mb-6">
            Los pasajeros ya pueden encontrar tu viaje. Te contactarán por WhatsApp.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/dashboard"
              className="inline-block px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-colors"
            >
              Ver mis viajes
            </Link>
            <button
              onClick={() => { setSubmitted(false); setForm({ eventName: '', customEvent: '', venue: '', date: '', departureLocation: '', departureTime: '', availableSeats: '3', price: '', notes: '' }) }}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Publicar otro viaje
            </button>
          </div>
        </div>
      </div>
    )
  }

  const inputClass =
    'w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition'
  const labelClass = 'text-sm font-medium text-zinc-300'

  const showCustomEvent = form.eventName === 'Otro evento...'

  // Fecha mínima: hoy en horario local (YYYY-MM-DD)
  const d = new Date()
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

  return (
    <div className="max-w-lg mx-auto w-full px-4 py-10">
      <h1 className="text-2xl font-bold text-white mb-1">Publicar viaje</h1>
      <p className="text-zinc-400 text-sm mb-8">
        Completa los datos y empieza a llevar pasajeros
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Evento */}
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Evento</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <select
              value={form.eventName}
              onChange={(e) => update('eventName', e.target.value)}
              required
              className={`${inputClass} pl-10 appearance-none`}
            >
              <option value="" disabled>Selecciona un evento</option>
              {EVENTS.map((ev) => (
                <option key={ev} value={ev} className="bg-zinc-900">
                  {ev}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom event */}
        {showCustomEvent && (
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Nombre del evento</label>
            <input
              type="text"
              value={form.customEvent}
              onChange={(e) => update('customEvent', e.target.value)}
              placeholder="Escribe el nombre del evento"
              required
              className={inputClass}
            />
          </div>
        )}

        {/* Venue */}
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Lugar del evento</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={form.venue}
              onChange={(e) => update('venue', e.target.value)}
              placeholder="ej: Estadio Atanasio Girardot"
              required
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {/* Date + Time row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Fecha del evento</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => update('date', e.target.value)}
              min={today}
              required
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Hora de salida</label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="time"
                value={form.departureTime}
                onChange={(e) => update('departureTime', e.target.value)}
                required
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
        </div>

        {/* Departure location */}
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>Punto de salida</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={form.departureLocation}
              onChange={(e) => update('departureLocation', e.target.value)}
              placeholder="ej: Metro Parque Berrío"
              required
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        {/* Seats + Price row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Cupos disponibles</label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <select
                value={form.availableSeats}
                onChange={(e) => update('availableSeats', e.target.value)}
                className={`${inputClass} pl-10 appearance-none`}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n} className="bg-zinc-900">
                    {n} {n === 1 ? 'cupo' : 'cupos'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Precio por persona</label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="number"
                value={form.price}
                onChange={(e) => update('price', e.target.value)}
                placeholder="ej: 8000"
                min="0"
                required
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="flex flex-col gap-1.5">
          <label className={labelClass}>
            Notas adicionales <span className="text-zinc-600 font-normal">(opcional)</span>
          </label>
          <div className="relative">
            <FileText className="absolute left-3 top-3.5 w-4 h-4 text-zinc-500" />
            <textarea
              value={form.notes}
              onChange={(e) => update('notes', e.target.value)}
              placeholder="ej: Paso por Envigado, salgo puntual..."
              rows={3}
              className={`${inputClass} pl-10 resize-none`}
            />
          </div>
        </div>

        <button
          type="submit"
          className="py-3.5 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-colors"
        >
          Publicar viaje
        </button>
      </form>
    </div>
  )
}
