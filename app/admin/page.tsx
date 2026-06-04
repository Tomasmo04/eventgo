'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck, Users, Car, CalendarCheck, Trash2, Pencil,
  RefreshCw, Loader2, AlertTriangle, Crown, UserCog,
  X, Plus, CheckCircle2, XCircle,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'

// ── Tipos ───────────────────────────────────────────────────────────────────
interface AdminUser {
  id: string; name: string; email: string; phone: string
  role: 'CONDUCTOR' | 'PASAJERO'; isAdmin: boolean; createdAt: string
  _count: { trips: number; bookings: number }
}
interface AdminTrip {
  id: string; eventName: string; venue: string; date: string; rawDate: string
  departureLocation: string; departureTime: string; price: number
  availableSeats: number; totalSeats: number; category: string; notes: string | null
  driverName: string; driverEmail: string; bookingsCount: number
}
interface AdminBooking {
  id: string; status: 'CONFIRMADO' | 'CANCELADO'; createdAt: string
  tripId: string; tripName: string; tripDate: string; tripVenue: string
  passengerId: string; passengerName: string; passengerEmail: string
}

type Tab = 'users' | 'trips' | 'bookings'
const CATEGORIES = ['Concierto', 'Fútbol', 'Festival', 'Cultural', 'Teatro']

// ── Helpers ─────────────────────────────────────────────────────────────────
const today = new Date().toISOString().split('T')[0]
const inputCls = 'w-full px-3 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition placeholder-zinc-500'
const ROLE_BADGE: Record<string, string> = {
  CONDUCTOR: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  PASAJERO:  'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
}

// ── Componente principal ─────────────────────────────────────────────────────
export default function AdminPage() {
  const { user, loading } = useAuth()
  const router = useRouter()

  const [tab, setTab] = useState<Tab>('users')
  const [users, setUsers]       = useState<AdminUser[]>([])
  const [trips, setTrips]       = useState<AdminTrip[]>([])
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)   // ID de la acción en curso

  // Modales
  const [editTrip, setEditTrip]         = useState<AdminTrip | null>(null)
  const [showNewTrip, setShowNewTrip]   = useState(false)
  const [showNewUser, setShowNewUser]   = useState(false)

  // Formularios genéricos
  const [tripForm, setTripForm]   = useState<Record<string, string>>({})
  const [userForm, setUserForm]   = useState<Record<string, string>>({})
  const [formErr, setFormErr]     = useState('')
  const [formSaving, setFormSaving] = useState(false)

  // ── Guardia ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!loading && (!user || !user.isAdmin)) router.push('/')
  }, [user, loading, router])

  useEffect(() => { if (user?.isAdmin) loadAll() }, [user])

  // ── Carga de datos ──────────────────────────────────────────────────────────
  async function loadAll() {
    setDataLoading(true)
    try {
      const id = user!.id
      const [uR, tR, bR] = await Promise.all([
        fetch(`/api/admin/users?requesterId=${id}`),
        fetch(`/api/admin/trips?requesterId=${id}`),
        fetch(`/api/admin/bookings?requesterId=${id}`),
      ])
      const [uD, tD, bD] = await Promise.all([uR.json(), tR.json(), bR.json()])
      if (uD.users)    setUsers(uD.users)
      if (tD.trips)    setTrips(tD.trips)
      if (bD.bookings) setBookings(bD.bookings)
    } finally { setDataLoading(false) }
  }

  // ── Acciones Usuarios ──────────────────────────────────────────────────────
  async function toggleRole(u: AdminUser) {
    setBusy(`role-${u.id}`)
    const newRole = u.role === 'CONDUCTOR' ? 'pasajero' : 'conductor'
    const res  = await fetch(`/api/admin/users/${u.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, role:newRole }) })
    const data = await res.json()
    if (res.ok) setUsers(p => p.map(x => x.id === u.id ? { ...x, role: data.user.role } : x))
    setBusy(null)
  }

  async function toggleAdmin(u: AdminUser) {
    setBusy(`adm-${u.id}`)
    const res  = await fetch(`/api/admin/users/${u.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, isAdmin:!u.isAdmin }) })
    const data = await res.json()
    if (res.ok) setUsers(p => p.map(x => x.id === u.id ? { ...x, isAdmin:data.user.isAdmin } : x))
    setBusy(null)
  }

  async function deleteUser(id: string) {
    if (!confirm('¿Eliminar usuario? Se borrarán sus viajes y reservas.')) return
    setBusy(`du-${id}`)
    const res = await fetch(`/api/admin/users/${id}`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id }) })
    if (res.ok) setUsers(p => p.filter(x => x.id !== id))
    else alert((await res.json()).error ?? 'Error.')
    setBusy(null)
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault(); setFormErr(''); setFormSaving(true)
    const res  = await fetch('/api/admin/users', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, ...userForm, isAdmin: userForm.isAdmin === 'true' }) })
    const data = await res.json()
    if (!res.ok) { setFormErr(data.error ?? 'Error.'); setFormSaving(false); return }
    setUsers(p => [data.user, ...p])
    setShowNewUser(false); setUserForm({})
    setFormSaving(false)
  }

  // ── Acciones Viajes ────────────────────────────────────────────────────────
  function openEditTrip(t: AdminTrip) {
    setEditTrip(t)
    setTripForm({ eventName:t.eventName, venue:t.venue, date:t.rawDate, departureLocation:t.departureLocation, departureTime:t.departureTime, availableSeats:String(t.availableSeats), price:String(t.price), category:t.category, notes:t.notes??'' })
    setFormErr('')
  }

  async function saveEditTrip(e: React.FormEvent) {
    e.preventDefault(); if (!editTrip) return; setFormErr(''); setFormSaving(true)
    const res  = await fetch(`/api/admin/trips/${editTrip.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, ...tripForm }) })
    const data = await res.json()
    if (!res.ok) { setFormErr(data.error ?? 'Error.'); setFormSaving(false); return }
    setTrips(p => p.map(t => t.id === editTrip.id ? data.trip : t))
    setEditTrip(null); setFormSaving(false)
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault(); setFormErr(''); setFormSaving(true)
    const res  = await fetch('/api/admin/trips', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, ...tripForm }) })
    const data = await res.json()
    if (!res.ok) { setFormErr(data.error ?? 'Error.'); setFormSaving(false); return }
    setTrips(p => [data.trip, ...p])
    setShowNewTrip(false); setTripForm({})
    setFormSaving(false)
  }

  async function deleteTrip(id: string) {
    if (!confirm('¿Eliminar viaje? Se cancelarán todas sus reservas.')) return
    setBusy(`dt-${id}`)
    const res = await fetch(`/api/admin/trips/${id}`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id }) })
    if (res.ok) { setTrips(p => p.filter(t => t.id !== id)); setBookings(p => p.filter(b => b.tripId !== id)) }
    else alert((await res.json()).error ?? 'Error.')
    setBusy(null)
  }

  // ── Acciones Reservas ──────────────────────────────────────────────────────
  async function toggleBookingStatus(b: AdminBooking) {
    const newStatus = b.status === 'CONFIRMADO' ? 'CANCELADO' : 'CONFIRMADO'
    setBusy(`bs-${b.id}`)
    const res = await fetch(`/api/admin/bookings/${b.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id, status:newStatus }) })
    if (res.ok) setBookings(p => p.map(x => x.id === b.id ? { ...x, status:newStatus } : x))
    else alert((await res.json()).error ?? 'Error.')
    setBusy(null)
  }

  async function deleteBooking(id: string) {
    if (!confirm('¿Eliminar esta reserva?')) return
    setBusy(`db-${id}`)
    const res = await fetch(`/api/admin/bookings/${id}`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ requesterId:user!.id }) })
    if (res.ok) setBookings(p => p.filter(x => x.id !== id))
    else alert((await res.json()).error ?? 'Error.')
    setBusy(null)
  }

  // ── Guards ─────────────────────────────────────────────────────────────────
  if (loading || !user) return <div className="flex flex-1 items-center justify-center"><Loader2 className="w-6 h-6 text-violet-500 animate-spin" /></div>
  if (!user.isAdmin) return (
    <div className="flex flex-1 items-center justify-center px-4 py-20 text-center">
      <div className="max-w-xs">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Acceso Denegado</h2>
        <p className="text-zinc-400 text-sm">No tienes permisos de administrador.</p>
      </div>
    </div>
  )

  const conductors = users.filter(u => u.role === 'CONDUCTOR')

  // ── Render principal ────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-10">

      {/* Header */}
      <div className="flex items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Panel de Administrador</h1>
            <p className="text-zinc-500 text-sm">CRUD completo sobre todas las tablas</p>
          </div>
        </div>
        <button onClick={loadAll} disabled={dataLoading}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-zinc-400 hover:text-white border border-zinc-700 rounded-xl hover:border-zinc-500 transition-colors">
          <RefreshCw className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`} /> Actualizar
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { label:'Usuarios',  value:users.length,    icon:<Users className="w-4 h-4 text-violet-400" /> },
          { label:'Admins',    value:users.filter(u=>u.isAdmin).length, icon:<Crown className="w-4 h-4 text-amber-400" /> },
          { label:'Viajes',    value:trips.length,    icon:<Car className="w-4 h-4 text-emerald-400" /> },
          { label:'Reservas',  value:bookings.length, icon:<CalendarCheck className="w-4 h-4 text-pink-400" /> },
        ].map(s => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center gap-3">
            {s.icon}
            <div><p className="text-xl font-bold text-white">{s.value}</p><p className="text-xs text-zinc-500">{s.label}</p></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-zinc-800">
        {([
          { key:'users',    label:'Usuarios',  icon:<Users className="w-4 h-4" /> },
          { key:'trips',    label:'Viajes',    icon:<Car   className="w-4 h-4" /> },
          { key:'bookings', label:'Reservas',  icon:<CalendarCheck className="w-4 h-4" /> },
        ] as { key:Tab; label:string; icon:React.ReactNode }[]).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl border-b-2 transition-colors ${
              tab === t.key ? 'border-violet-500 text-violet-300' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {dataLoading
        ? <div className="flex items-center justify-center py-20 gap-3 text-zinc-500"><Loader2 className="w-5 h-5 animate-spin" /><span className="text-sm">Cargando...</span></div>
        : (
        <>
          {/* ══════════ TAB USUARIOS ══════════ */}
          {tab === 'users' && (
            <>
              <div className="flex justify-end mb-3">
                <button onClick={() => { setShowNewUser(true); setUserForm({ role:'pasajero' }); setFormErr('') }}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-xl transition-colors">
                  <Plus className="w-4 h-4" /> Nuevo usuario
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-zinc-900 border-b border-zinc-800">
                      {['Nombre','Correo','Rol','Admin','Actividad','Acciones'].map(h => (
                        <th key={h} className={`px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider ${h==='Acciones'?'text-right':'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {users.map(u => {
                      const isMe = u.id === user.id
                      return (
                        <tr key={u.id} className="bg-zinc-950 hover:bg-zinc-900 transition-colors">
                          <td className="px-4 py-3 font-medium text-white whitespace-nowrap">
                            {u.name} {isMe && <span className="text-xs text-zinc-600">(tú)</span>}
                          </td>
                          <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">{u.email}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${ROLE_BADGE[u.role]}`}>
                              {u.role === 'CONDUCTOR' ? 'Conductor' : 'Pasajero'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {u.isAdmin
                              ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full"><Crown className="w-3 h-3" />Admin</span>
                              : <span className="text-xs text-zinc-600">—</span>}
                          </td>
                          <td className="px-4 py-3 text-zinc-500 text-xs">{u._count.trips} viajes · {u._count.bookings} reservas</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => toggleRole(u)} disabled={!!busy||isMe}
                                className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800 border border-zinc-700 rounded-lg hover:border-zinc-500 disabled:opacity-40 transition-colors">
                                {busy===`role-${u.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : u.role==='CONDUCTOR' ? '→ Pasajero' : '→ Conductor'}
                              </button>
                              <button onClick={() => toggleAdmin(u)} disabled={!!busy||isMe}
                                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border disabled:opacity-40 transition-colors ${u.isAdmin ? 'text-amber-300 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20' : 'text-zinc-300 bg-zinc-800 border-zinc-700 hover:border-zinc-500'}`}>
                                {busy===`adm-${u.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : u.isAdmin ? '✕ Admin' : '+ Admin'}
                              </button>
                              <button onClick={() => deleteUser(u.id)} disabled={!!busy||isMe}
                                className="p-1.5 text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg hover:bg-red-500/20 disabled:opacity-40 transition-colors">
                                {busy===`du-${u.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {users.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-zinc-600">Sin usuarios.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════ TAB VIAJES ══════════ */}
          {tab === 'trips' && (
            <>
              <div className="flex justify-end mb-3">
                <button onClick={() => { setShowNewTrip(true); setTripForm({ availableSeats:'3', category:'Cultural' }); setFormErr('') }}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-xl transition-colors">
                  <Plus className="w-4 h-4" /> Nuevo viaje
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-zinc-900 border-b border-zinc-800">
                      {['Evento','Conductor','Fecha','Precio','Cupos','Reservas','Acciones'].map(h => (
                        <th key={h} className={`px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider ${h==='Acciones'?'text-right':'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {trips.map(t => (
                      <tr key={t.id} className="bg-zinc-950 hover:bg-zinc-900 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium text-white whitespace-nowrap">{t.eventName}</p>
                          <p className="text-xs text-zinc-500">{t.venue}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-zinc-300 whitespace-nowrap">{t.driverName}</p>
                          <p className="text-xs text-zinc-600">{t.driverEmail}</p>
                        </td>
                        <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                          {t.date}<br /><span className="text-xs text-zinc-600">{t.departureTime}</span>
                        </td>
                        <td className="px-4 py-3 text-emerald-400 font-semibold whitespace-nowrap">${t.price.toLocaleString('es-CO')}</td>
                        <td className="px-4 py-3 text-zinc-400">{t.availableSeats}/{t.totalSeats}</td>
                        <td className="px-4 py-3 text-zinc-400">{t.bookingsCount}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEditTrip(t)} disabled={!!busy}
                              className="p-1.5 text-violet-400 bg-violet-500/10 border border-violet-500/25 rounded-lg hover:bg-violet-500/20 disabled:opacity-40 transition-colors" title="Editar">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => deleteTrip(t.id)} disabled={!!busy}
                              className="p-1.5 text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg hover:bg-red-500/20 disabled:opacity-40 transition-colors" title="Eliminar">
                              {busy===`dt-${t.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {trips.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-zinc-600">Sin viajes publicados.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ══════════ TAB RESERVAS ══════════ */}
          {tab === 'bookings' && (
            <div className="overflow-x-auto rounded-2xl border border-zinc-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-zinc-900 border-b border-zinc-800">
                    {['Viaje','Pasajero','Estado','Fecha reserva','Acciones'].map(h => (
                      <th key={h} className={`px-4 py-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider ${h==='Acciones'?'text-right':'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {bookings.map(b => (
                    <tr key={b.id} className="bg-zinc-950 hover:bg-zinc-900 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white whitespace-nowrap">{b.tripName}</p>
                        <p className="text-xs text-zinc-500">{b.tripDate} · {b.tripVenue}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-zinc-300 whitespace-nowrap">{b.passengerName}</p>
                        <p className="text-xs text-zinc-600">{b.passengerEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        {b.status === 'CONFIRMADO'
                          ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full"><CheckCircle2 className="w-3 h-3" />Confirmado</span>
                          : <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 bg-red-500/15 border border-red-500/30 px-2.5 py-1 rounded-full"><XCircle className="w-3 h-3" />Cancelado</span>}
                      </td>
                      <td className="px-4 py-3 text-zinc-500 whitespace-nowrap text-xs">
                        {new Date(b.createdAt).toLocaleDateString('es-CO')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => toggleBookingStatus(b)} disabled={!!busy}
                            title={b.status==='CONFIRMADO' ? 'Cancelar reserva' : 'Reconfirmar reserva'}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border disabled:opacity-40 transition-colors ${
                              b.status==='CONFIRMADO'
                                ? 'text-red-300 bg-red-500/10 border-red-500/25 hover:bg-red-500/20'
                                : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25 hover:bg-emerald-500/20'}`}>
                            {busy===`bs-${b.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : b.status==='CONFIRMADO' ? 'Cancelar' : 'Reconfirmar'}
                          </button>
                          <button onClick={() => deleteBooking(b.id)} disabled={!!busy}
                            className="p-1.5 text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg hover:bg-red-500/20 disabled:opacity-40 transition-colors">
                            {busy===`db-${b.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bookings.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-zinc-600">Sin reservas registradas.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ══════════ MODAL: EDITAR VIAJE ══════════ */}
      {editTrip && (
        <Modal title="Editar viaje" sub={`Conductor: ${editTrip.driverName}`} onClose={() => setEditTrip(null)}>
          <form onSubmit={saveEditTrip}>
            <TripFields form={tripForm} setForm={setTripForm} conductors={conductors} showDriver={false} />
            {formErr && <ErrMsg msg={formErr} />}
            <ModalFooter onCancel={() => setEditTrip(null)} saving={formSaving} label="Guardar cambios" />
          </form>
        </Modal>
      )}

      {/* ══════════ MODAL: NUEVO VIAJE ══════════ */}
      {showNewTrip && (
        <Modal title="Nuevo viaje" sub="El admin puede asignar cualquier conductor" onClose={() => setShowNewTrip(false)}>
          <form onSubmit={createTrip}>
            <TripFields form={tripForm} setForm={setTripForm} conductors={conductors} showDriver={true} />
            {formErr && <ErrMsg msg={formErr} />}
            <ModalFooter onCancel={() => setShowNewTrip(false)} saving={formSaving} label="Crear viaje" />
          </form>
        </Modal>
      )}

      {/* ══════════ MODAL: NUEVO USUARIO ══════════ */}
      {showNewUser && (
        <Modal title="Nuevo usuario" sub="Sin restricción de dominio de correo" onClose={() => setShowNewUser(false)}>
          <form onSubmit={createUser}>
            <div className="flex flex-col gap-4">
              {[
                { label:'Nombre completo', field:'name', type:'text', placeholder:'Nombre' },
                { label:'Correo',          field:'email', type:'email', placeholder:'correo@ejemplo.com' },
                { label:'Celular',         field:'phone', type:'tel',   placeholder:'300 000 0000' },
                { label:'Contraseña',      field:'password', type:'password', placeholder:'Mínimo 6 caracteres' },
              ].map(({ label, field, type, placeholder }) => (
                <div key={field} className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">{label}</label>
                  <input type={type} required placeholder={placeholder} value={userForm[field] ?? ''}
                    onChange={e => setUserForm(p => ({ ...p, [field]: e.target.value }))}
                    className={inputCls} />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Rol</label>
                  <select value={userForm.role ?? 'pasajero'} onChange={e => setUserForm(p => ({ ...p, role: e.target.value }))}
                    className={`${inputCls} appearance-none`}>
                    <option value="pasajero" className="bg-zinc-800">Pasajero</option>
                    <option value="conductor" className="bg-zinc-800">Conductor</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-zinc-400">Permisos</label>
                  <select value={userForm.isAdmin ?? 'false'} onChange={e => setUserForm(p => ({ ...p, isAdmin: e.target.value }))}
                    className={`${inputCls} appearance-none`}>
                    <option value="false" className="bg-zinc-800">Usuario normal</option>
                    <option value="true"  className="bg-zinc-800">Administrador</option>
                  </select>
                </div>
              </div>
            </div>
            {formErr && <ErrMsg msg={formErr} />}
            <ModalFooter onCancel={() => setShowNewUser(false)} saving={formSaving} label="Crear usuario" />
          </form>
        </Modal>
      )}
    </div>
  )
}

// ── Sub-componentes ──────────────────────────────────────────────────────────
function Modal({ title, sub, onClose, children }: { title:string; sub:string; onClose:()=>void; children:React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">{sub}</p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

const inputCls2 = 'w-full px-3 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition placeholder-zinc-500'

function TripFields({ form, setForm, conductors, showDriver }: {
  form: Record<string,string>; setForm: React.Dispatch<React.SetStateAction<Record<string,string>>>
  conductors: AdminUser[]; showDriver: boolean
}) {
  const f = (field: string, val: string) => setForm(p => ({ ...p, [field]: val }))
  const today = new Date().toISOString().split('T')[0]
  return (
    <div className="flex flex-col gap-4">
      {showDriver && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">Conductor</label>
          <select required value={form.driverId??''} onChange={e => f('driverId', e.target.value)} className={`${inputCls2} appearance-none`}>
            <option value="" disabled className="bg-zinc-800">Selecciona un conductor</option>
            {conductors.map(c => <option key={c.id} value={c.id} className="bg-zinc-800">{c.name} — {c.email}</option>)}
          </select>
        </div>
      )}
      {[
        { label:'Nombre del evento',  field:'eventName', type:'text', placeholder:'ej: Concierto de Feid' },
        { label:'Lugar del evento',   field:'venue',     type:'text', placeholder:'ej: Estadio Atanasio' },
        { label:'Punto de salida',    field:'departureLocation', type:'text', placeholder:'ej: Metro Berrío' },
      ].map(({ label, field, type, placeholder }) => (
        <div key={field} className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">{label}</label>
          <input type={type} required placeholder={placeholder} value={form[field]??''} onChange={e => f(field, e.target.value)} className={inputCls2} />
        </div>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">Fecha</label>
          <input type="date" required min={today} value={form.date??''} onChange={e => f('date', e.target.value)} className={inputCls2} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">Hora de salida</label>
          <input type="time" required value={form.departureTime??''} onChange={e => f('departureTime', e.target.value)} className={inputCls2} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">Cupos</label>
          <select value={form.availableSeats??'3'} onChange={e => f('availableSeats', e.target.value)} className={`${inputCls2} appearance-none`}>
            {[1,2,3,4,5,6].map(n => <option key={n} value={n} className="bg-zinc-800">{n} {n===1?'cupo':'cupos'}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-zinc-400">Precio (COP)</label>
          <input type="number" required min="0" placeholder="ej: 8000" value={form.price??''} onChange={e => f('price', e.target.value)} className={inputCls2} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-zinc-400">Categoría</label>
        <select value={form.category??'Cultural'} onChange={e => f('category', e.target.value)} className={`${inputCls2} appearance-none`}>
          {['Concierto','Fútbol','Festival','Cultural','Teatro'].map(c => <option key={c} value={c} className="bg-zinc-800">{c}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-zinc-400">Notas (opcional)</label>
        <textarea rows={2} placeholder="Información adicional..." value={form.notes??''} onChange={e => f('notes', e.target.value)} className={`${inputCls2} resize-none`} />
      </div>
    </div>
  )
}

function ErrMsg({ msg }: { msg: string }) {
  return <p className="mt-3 text-sm text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-2 rounded-xl">{msg}</p>
}

function ModalFooter({ onCancel, saving, label }: { onCancel:()=>void; saving:boolean; label:string }) {
  return (
    <div className="flex gap-3 mt-5 pt-4 border-t border-zinc-800">
      <button type="button" onClick={onCancel} disabled={saving}
        className="flex-1 py-2.5 text-sm font-medium text-zinc-300 bg-zinc-800 border border-zinc-700 rounded-xl hover:bg-zinc-700 transition-colors">
        Cancelar
      </button>
      <button type="submit" disabled={saving}
        className="flex-1 py-2.5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-1.5">
        {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Guardando...</> : label}
      </button>
    </div>
  )
}
