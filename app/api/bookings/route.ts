import { prisma } from '@/lib/prisma'

// Formateador de Trip de Prisma → forma que espera TripCard
function formatTrip(trip: {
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
}) {
  const d = new Date(trip.date)
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

  return {
    id: trip.id,
    eventName: trip.eventName,
    venue: trip.venue,
    date: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
    day: days[d.getDay()],
    departureLocation: trip.departureLocation,
    departureTime: trip.departureTime,
    price: trip.price,
    availableSeats: trip.availableSeats,
    totalSeats: trip.totalSeats,
    category: trip.category,
    notes: trip.notes ?? undefined,
    driver: {
      name: trip.driver.name,
      phone: trip.driver.phone,
      rating: trip.driver.rating,
      trips: trip._count.bookings,
    },
  }
}

// GET /api/bookings?passengerId=xxx
// Devuelve todos los viajes reservados por el usuario
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const passengerId = searchParams.get('passengerId')

    if (!passengerId) {
      return Response.json({ error: 'Se requiere passengerId.' }, { status: 400 })
    }

    const bookings = await prisma.booking.findMany({
      where: {
        passengerId,
        status: 'CONFIRMADO',
      },
      include: {
        trip: {
          include: {
            driver: {
              select: { name: true, phone: true, rating: true },
            },
            _count: { select: { bookings: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const trips = bookings.map((b: typeof bookings[number]) => ({
      bookingId: b.id,
      status: b.status,
      ...formatTrip(b.trip),
    }))

    return Response.json({ trips })
  } catch (error) {
    console.error('[GET /api/bookings]', error)
    return Response.json({ error: 'Error al obtener las reservas.' }, { status: 500 })
  }
}

// POST /api/bookings
// Crea una reserva asociando el pasajero al viaje
export async function POST(request: Request) {
  try {
    const { tripId, passengerId } = await request.json()

    if (!tripId || !passengerId) {
      return Response.json({ error: 'tripId y passengerId son obligatorios.' }, { status: 400 })
    }

    // Verificar que el viaje existe y tiene cupos
    const trip = await prisma.trip.findUnique({ where: { id: tripId } })

    if (!trip) {
      return Response.json({ error: 'El viaje no existe.' }, { status: 404 })
    }
    if (trip.availableSeats <= 0) {
      return Response.json({ error: 'El viaje ya no tiene cupos disponibles.' }, { status: 409 })
    }
    if (trip.driverId === passengerId) {
      return Response.json({ error: 'No puedes reservar tu propio viaje.' }, { status: 400 })
    }

    // Verificar que el usuario no haya reservado este viaje ya
    const existing = await prisma.booking.findFirst({
      where: { tripId, passengerId, status: 'CONFIRMADO' },
    })
    if (existing) {
      return Response.json({ error: 'Ya tienes una reserva para este viaje.' }, { status: 409 })
    }

    // Crear reserva y decrementar cupos en una transacción
    const [booking] = await prisma.$transaction([
      prisma.booking.create({
        data: { tripId, passengerId },
      }),
      prisma.trip.update({
        where: { id: tripId },
        data: { availableSeats: { decrement: 1 } },
      }),
    ])

    return Response.json({ booking }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/bookings]', error)
    return Response.json({ error: 'Error al crear la reserva.' }, { status: 500 })
  }
}
