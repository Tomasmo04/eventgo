'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Car, Users, PlusCircle, Search, Inbox, Loader2, History, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import type { Trip } from '@/lib/mockData'
import TripHistory from '@/components/TripHistory'
import DriverVerification from '@/components/DriverVerification'
import TripCard from '@/components/TripCard'
import DriverTripCard from '@/components/DriverTripCard'

export default function DashboardPage() {
  const { user, loading, logout, updateUser } = useAuth()
  const router = useRouter()

  const [publishedTrips, setPublishedTrips] = useState<Trip[]>([])
  const [bookedTrips, setBookedTrips] = useState<Trip[]>([])
  const [tripsLoading, setTripsLoading] = useState(true)

  // Redirigir si no hay sesión
  useEffect(() => {
    if (!loading && !user) router.push('/auth/login')
  }, [user, loading, router])

  // Cargar datos reales cuando el usuario esté disponible
  useEffect(() => {
    if (!user) return

    const isDriver = user.role === 'conductor'

    async function fetchData() {
      setTripsLoading(true)
      try {
        const [tripsRes, bookingsRes] = await Promise.all([
          // Viajes publicados como conductor
          isDriver
            ? fetch(`/api/trips?driverId=${user!.id}`)
            : Promise.resolve(null),
          // Viajes reservados como pasajero
          fetch(`/api/bookings?passengerId=${user!.id}`),
        ])

        if (tripsRes) {
          const data = await tripsRes.json()
          setPublishedTrips(data.trips ?? [])
        }

        if (bookingsRes) {
          const data = await bookingsRes.json()
          setBookedTrips(data.trips ?? [])
        }
      } catch (err) {
        console.error('Error cargando datos del dashboard:', err)
      } finally {
        setTripsLoading(false)
      }
    }

    fetchData()
  }, [user])

  if (loading || !user) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    )
  }

  const isDriver = user.role === 'conductor'

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-10">
      {/* Welcome header */}
      <div className="flex items-start justify-between mb-8 gap-4">
        <div>
          <p className="text-zinc-400 text-sm">Bienvenido de nuevo,</p>
          <h1 className="text-2xl font-bold text-white">{user.name}</h1>
          <span
            className={`inline-flex items-center gap-1.5 mt-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
              isDriver
                ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isDriver ? <Car className="w-3 h-3" /> : <Users className="w-3 h-3" />}
            {isDriver ? 'Conductor' : 'Pasajero'}
          </span>
        </div>
        <button
          onClick={logout}
          className="text-sm text-zinc-500 hover:text-white transition-colors shrink-0"
        >
          Cerrar sesión
        </button>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3 mb-10">
        <Link
          href="/buscar"
          className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
            <Search className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Buscar viaje</p>
            <p className="text-xs text-zinc-500">Ver disponibles</p>
          </div>
        </Link>
        <Link
          href="/publicar"
          className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
            <PlusCircle className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Publicar viaje</p>
            <p className="text-xs text-zinc-500">Como conductor</p>
          </div>
        </Link>
      </div>

      {/* Verificación de conductor (OCR/IA) */}
      <section className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-violet-400" />
          <h2 className="text-lg font-semibold text-white">Verificación de conductor</h2>
        </div>
        <DriverVerification
          userId={user.id}
          onStatusChange={(verificationStatus, role) => updateUser({ verificationStatus, role })}
        />
      </section>

      {/* Historial de viajes (próximos y completados) */}
      <section className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-violet-400" />
          <h2 className="text-lg font-semibold text-white">Historial de viajes</h2>
        </div>
        <TripHistory userId={user.id} />
      </section>

      {/* Loading skeleton */}
      {tripsLoading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Cargando tus viajes...</span>
        </div>
      ) : (
        <>
          {/* Viajes publicados — solo conductores */}
          {isDriver && (
            <section className="mb-10">
              <div className="flex items-center gap-2 mb-4">
                <Car className="w-4 h-4 text-violet-400" />
                <h2 className="text-lg font-semibold text-white">Mis viajes publicados</h2>
                <span className="ml-auto text-xs text-zinc-500">{publishedTrips.length} viaje(s)</span>
              </div>
              {publishedTrips.length === 0 ? (
                <EmptyState
                  message="No has publicado ningún viaje todavía."
                  action={{ label: 'Publicar mi primer viaje', href: '/publicar' }}
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {publishedTrips.map((trip) => (
                    <DriverTripCard
                      key={trip.id}
                      trip={trip}
                      requesterId={user.id}
                      onDeleted={(id) =>
                        setPublishedTrips((prev) => prev.filter((t) => t.id !== id))
                      }
                      onUpdated={(updated) =>
                        setPublishedTrips((prev) =>
                          prev.map((t) => (t.id === updated.id ? updated : t))
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Viajes reservados */}
          <section>
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-lg font-semibold text-white">
                {isDriver ? 'Viajes como pasajero' : 'Mis reservas'}
              </h2>
              <span className="ml-auto text-xs text-zinc-500">{bookedTrips.length} reserva(s)</span>
            </div>
            {bookedTrips.length === 0 ? (
              <EmptyState
                message="Aún no tienes viajes reservados."
                action={{ label: 'Buscar un viaje', href: '/buscar' }}
              />
            ) : (
              <div className="flex flex-col gap-4">
                {bookedTrips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function EmptyState({
  message,
  action,
}: {
  message: string
  action: { label: string; href: string }
}) {
  return (
    <div className="text-center py-10 rounded-2xl border border-dashed border-zinc-800">
      <Inbox className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
      <p className="text-zinc-500 text-sm">{message}</p>
      <Link
        href={action.href}
        className="inline-block mt-4 text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors"
      >
        {action.label} →
      </Link>
    </div>
  )
}
