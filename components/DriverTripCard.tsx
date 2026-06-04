'use client'

import { useState } from 'react'
import {
  Pencil, Trash2, X, AlertTriangle, Loader2,
  MapPin, Clock, Users, Star, DollarSign,
} from 'lucide-react'
import type { Trip } from '@/lib/mockData'

const CATEGORIES = ['Concierto', 'Fútbol', 'Festival', 'Cultural', 'Teatro'] as const
const CATEGORY_STYLES: Record<string, string> = {
  Concierto: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Fútbol:    'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Festival:  'bg-pink-500/15 text-pink-300 border-pink-500/30',
  Cultural:  'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Teatro:    'bg-blue-500/15 text-blue-300 border-blue-500/30',
}

interface Props {
  trip: Trip
  requesterId: string
  onDeleted: (id: string) => void
  onUpdated: (updated: Trip) => void
}

type EditForm = {
  eventName: string
  venue: string
  date: string
  departureLocation: string
  departureTime: string
  availableSeats: string
  price: string
  category: string
  notes: string
}

export default function DriverTripCard({ trip, requesterId, onDeleted, onUpdated }: Props) {
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showEditModal, setShowEditModal]     = useState(false)
  const [deleting, setDeleting]               = useState(false)
  const [saving, setSaving]                   = useState(false)
  const [editError, setEditError]             = useState('')

  const [editForm, setEditForm] = useState<EditForm>({
    eventName:         trip.eventName,
    venue:             trip.venue,
    date:              trip.rawDate ?? '',
    departureLocation: trip.departureLocation,
    departureTime:     trip.departureTime,
    availableSeats:    String(trip.availableSeats),
    price:             String(trip.price),
    category:          trip.category,
    notes:             trip.notes ?? '',
  })

  function upd(field: keyof EditForm, value: string) {
    setEditForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterId }),
      })
      if (!res.ok) {
        const data = await res.json()
        alert(data.error ?? 'Error al eliminar el viaje.')
        return
      }
      onDeleted(trip.id)
    } finally {
      setDeleting(false)
      setShowDeleteModal(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setEditError('')
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editForm, requesterId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setEditError(data.error ?? 'Error al guardar los cambios.')
        return
      }
      onUpdated(data.trip as Trip)
      setShowEditModal(false)
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full px-3 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition'

  // Fecha mínima: hoy en horario local (YYYY-MM-DD)
  const _d = new Date()
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`

  return (
    <>
      {/* ── TRIP CARD INLINE (replicamos el diseño de TripCard) ── */}
      <div className="flex flex-col gap-4 rounded-2xl bg-zinc-900 border border-zinc-800 p-5">
        {/* Top row */}
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${CATEGORY_STYLES[trip.category] ?? CATEGORY_STYLES['Cultural']}`}>
            {trip.category}
          </span>
          <span className="text-xs text-zinc-500">{trip.day} {trip.date}</span>
        </div>

        {/* Event name */}
        <div>
          <h3 className="text-base font-semibold text-white leading-snug">{trip.eventName}</h3>
          <p className="text-sm text-zinc-500 mt-0.5">{trip.venue}</p>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <MapPin className="w-4 h-4 text-zinc-600 shrink-0" />
            <span>Sale desde: <span className="text-zinc-200">{trip.departureLocation}</span></span>
          </div>
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Clock className="w-4 h-4 text-zinc-600 shrink-0" />
            <span>Hora de salida: <span className="text-zinc-200">{trip.departureTime}</span></span>
          </div>
        </div>

        {trip.notes && (
          <p className="text-xs text-zinc-500 bg-zinc-800 rounded-lg px-3 py-2 italic">
            "{trip.notes}"
          </p>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-white">{trip.driver.name}</span>
            <div className="flex items-center gap-1 mt-0.5">
              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              <span className="text-xs text-zinc-400">{trip.driver.rating} · {trip.driver.trips} viajes</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-base font-bold text-emerald-400">{trip.price.toLocaleString('es-CO')}</span>
            <span className="text-xs text-zinc-500 ml-1">
              <Users className="w-3 h-3 inline mr-0.5" />
              {trip.availableSeats} cupo(s)
            </span>
          </div>
        </div>

        {/* ── BOTONES DE ACCIÓN DEL CONDUCTOR ── */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => { setEditError(''); setShowEditModal(true) }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium text-violet-300 bg-violet-500/10 border border-violet-500/25 rounded-xl hover:bg-violet-500/20 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" /> Editar
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-medium text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Eliminar
          </button>
        </div>
      </div>

      {/* ── MODAL: CONFIRMAR ELIMINACIÓN ── */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-700 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <h2 className="text-lg font-bold text-white">¿Eliminar este viaje?</h2>
            </div>

            <p className="text-sm text-zinc-400 mb-2 leading-relaxed">
              Estás a punto de eliminar el viaje a{' '}
              <span className="text-white font-medium">{trip.eventName}</span>.
            </p>
            <p className="text-xs text-red-400/80 mb-6">
              Esta acción cancelará todas las reservas asociadas y no se puede deshacer.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="flex-1 py-2.5 text-sm font-medium text-zinc-300 bg-zinc-800 border border-zinc-700 rounded-xl hover:bg-zinc-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                {deleting ? <><Loader2 className="w-4 h-4 animate-spin" /> Eliminando...</> : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: EDITAR VIAJE ── */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
              <h2 className="text-lg font-bold text-white">Editar viaje</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable form body */}
            <form onSubmit={handleSave} className="overflow-y-auto flex-1 px-6 py-5">
              <div className="flex flex-col gap-4">
                {/* Nombre del evento */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Nombre del evento</label>
                  <input
                    type="text"
                    value={editForm.eventName}
                    onChange={(e) => upd('eventName', e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                {/* Lugar del evento */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Lugar del evento</label>
                  <input
                    type="text"
                    value={editForm.venue}
                    onChange={(e) => upd('venue', e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                {/* Fecha + Hora fila */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-zinc-400">Fecha</label>
                    <input
                      type="date"
                      value={editForm.date}
                      onChange={(e) => upd('date', e.target.value)}
                      min={today}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-zinc-400">Hora de salida</label>
                    <input
                      type="time"
                      value={editForm.departureTime}
                      onChange={(e) => upd('departureTime', e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Punto de salida */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Punto de salida</label>
                  <input
                    type="text"
                    value={editForm.departureLocation}
                    onChange={(e) => upd('departureLocation', e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                {/* Cupos + Precio fila */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-zinc-400">Cupos disponibles</label>
                    <select
                      value={editForm.availableSeats}
                      onChange={(e) => upd('availableSeats', e.target.value)}
                      className={`${inputClass} appearance-none`}
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n} className="bg-zinc-800">
                          {n} {n === 1 ? 'cupo' : 'cupos'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-zinc-400">Precio (COP)</label>
                    <input
                      type="number"
                      value={editForm.price}
                      onChange={(e) => upd('price', e.target.value)}
                      min="0"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Categoría */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Categoría</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => upd('category', e.target.value)}
                    className={`${inputClass} appearance-none`}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-zinc-800">{c}</option>
                    ))}
                  </select>
                </div>

                {/* Notas */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Notas (opcional)</label>
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => upd('notes', e.target.value)}
                    rows={2}
                    placeholder="Ej: Paso por Envigado, salgo puntual..."
                    className={`${inputClass} resize-none`}
                  />
                </div>

                {editError && (
                  <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl">
                    {editError}
                  </p>
                )}
              </div>
            </form>

            {/* Modal footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={saving}
                className="flex-1 py-2.5 text-sm font-medium text-zinc-300 bg-zinc-800 border border-zinc-700 rounded-xl hover:bg-zinc-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</> : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
