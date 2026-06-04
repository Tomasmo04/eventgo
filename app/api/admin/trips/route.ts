import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'

function formatTrip(t: {
  id: string; eventName: string; venue: string; date: Date
  departureLocation: string; departureTime: string; availableSeats: number
  totalSeats: number; price: number; category: string; notes: string | null
  createdAt: Date; driver: { name: string; email: string }
  _count: { bookings: number }
}) {
  const d = new Date(t.date)
  const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
  return {
    id: t.id, eventName: t.eventName, venue: t.venue,
    date: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
    rawDate: d.toISOString().split('T')[0],
    departureLocation: t.departureLocation, departureTime: t.departureTime,
    price: t.price, availableSeats: t.availableSeats, totalSeats: t.totalSeats,
    category: t.category, notes: t.notes,
    driverName: t.driver.name, driverEmail: t.driver.email,
    bookingsCount: t._count.bookings, createdAt: t.createdAt.toISOString(),
  }
}

// GET /api/admin/trips?requesterId=xxx — todos los viajes del sistema
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    if (!(await validateAdmin(searchParams.get('requesterId')))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const trips = await prisma.trip.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        driver: { select: { name: true, email: true } },
        _count: { select: { bookings: true } },
      },
    })

    return Response.json({ trips: trips.map(formatTrip) })
  } catch (error) {
    console.error('[GET /api/admin/trips]', error)
    return Response.json({ error: 'Error al obtener viajes.' }, { status: 500 })
  }
}

// POST /api/admin/trips — el admin crea un viaje para cualquier conductor
export async function POST(request: Request) {
  try {
    const {
      requesterId, driverId, eventName, venue, date,
      departureLocation, departureTime, availableSeats, price, category, notes,
    } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    if (!driverId || !eventName || !venue || !date || !departureLocation || !departureTime || !price) {
      return Response.json({ error: 'Faltan campos obligatorios.' }, { status: 400 })
    }

    const driver = await prisma.user.findUnique({ where: { id: driverId } })
    if (!driver) {
      return Response.json({ error: 'El conductor seleccionado no existe.' }, { status: 404 })
    }

    const seats = parseInt(availableSeats) || 3

    const trip = await prisma.trip.create({
      data: {
        eventName, venue, date: new Date(date), departureLocation, departureTime,
        availableSeats: seats, totalSeats: seats,
        price: parseFloat(price), category: category ?? 'Cultural',
        notes: notes || null, driverId,
      },
      include: {
        driver: { select: { name: true, email: true } },
        _count: { select: { bookings: true } },
      },
    })

    return Response.json({ trip: formatTrip(trip) }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/trips]', error)
    return Response.json({ error: 'Error al crear el viaje.' }, { status: 500 })
  }
}
