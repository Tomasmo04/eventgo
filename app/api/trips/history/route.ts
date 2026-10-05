import { prisma } from '@/lib/prisma'

// Los viajes guardan `date` (medianoche UTC) y `departureTime` ("HH:MM") por separado.
// Se combinan en un instante real usando la zona horaria del evento.
const EVENT_TZ_OFFSET = '-05:00'

function getDepartureAt(date: Date, departureTime: string): Date {
  const day = date.toISOString().slice(0, 10)
  const time = /^\d{1,2}:\d{2}$/.test(departureTime) ? departureTime.padStart(5, '0') : '00:00'
  const parsed = new Date(`${day}T${time}:00${EVENT_TZ_OFFSET}`)
  return Number.isNaN(parsed.getTime()) ? date : parsed
}

// GET /api/trips/history?userId=xxx
// Devuelve { upcoming, completed } con los viajes del usuario como conductor o pasajero.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')?.trim()

    if (!userId) {
      return Response.json({ error: 'Se requiere userId.' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
    if (!user) {
      return Response.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }

    const tripInclude = {
      driver: { select: { id: true, name: true, rating: true } },
      bookings: {
        where: { status: 'CONFIRMADO' as const },
        select: { passenger: { select: { id: true, name: true } } },
      },
    }

    const [driverTrips, passengerBookings] = await Promise.all([
      prisma.trip.findMany({ where: { driverId: userId }, include: tripInclude }),
      prisma.booking.findMany({
        where: { passengerId: userId, status: 'CONFIRMADO' },
        include: { trip: { include: tripInclude } },
      }),
    ])

    type TripRow = (typeof driverTrips)[number]

    const now = new Date()

    const toItem = (trip: TripRow, role: 'CONDUCTOR' | 'PASAJERO') => {
      const departureAt = getDepartureAt(trip.date, trip.departureTime)
      const isDriver = role === 'CONDUCTOR'
      return {
        id: trip.id,
        role,
        eventName: trip.eventName,
        venue: trip.venue,
        origin: trip.departureLocation,
        destination: trip.venue,
        dateTime: departureAt.toISOString(),
        price: trip.price,
        status: departureAt.getTime() > now.getTime() ? ('PENDING' as const) : ('COMPLETED' as const),
        driver: trip.driver,
        passengerCount: trip.bookings.length,
        // La lista de pasajeros solo se expone al conductor
        passengers: isDriver ? trip.bookings.map((b) => b.passenger) : [],
      }
    }

    const items = [
      ...driverTrips.map((t) => toItem(t, 'CONDUCTOR')),
      ...passengerBookings.map((b) => toItem(b.trip, 'PASAJERO')),
    ]

    const byDate = (a: { dateTime: string }, b: { dateTime: string }) =>
      new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()

    const upcoming = items.filter((i) => i.status === 'PENDING').sort(byDate)
    const completed = items.filter((i) => i.status === 'COMPLETED').sort((a, b) => byDate(b, a))

    return Response.json({ upcoming, completed })
  } catch (error) {
    console.error('[GET /api/trips/history]', error)
    return Response.json({ error: 'Error al obtener el historial de viajes.' }, { status: 500 })
  }
}
