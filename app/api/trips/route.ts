import { prisma } from '@/lib/prisma'

// GET /api/trips — devuelve viajes. Acepta ?driverId=xxx para filtrar por conductor
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const driverId = searchParams.get('driverId') ?? undefined

    const trips = await prisma.trip.findMany({
      where: driverId ? { driverId } : undefined,
      orderBy: { date: 'asc' },
      include: {
        driver: {
          select: { name: true, phone: true, rating: true },
        },
        _count: { select: { bookings: true } },
      },
    })

    // Transformar al formato que espera el frontend (compatible con TripCard)
    const formatted = trips.map((t: typeof trips[number]) => {
      const date = new Date(t.date)
      const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

      return {
        id: t.id,
        eventName: t.eventName,
        venue: t.venue,
        date: `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`,
        day: days[date.getDay()],
        departureLocation: t.departureLocation,
        departureTime: t.departureTime,
        price: t.price,
        availableSeats: t.availableSeats,
        totalSeats: t.totalSeats,
        category: t.category,
        notes: t.notes ?? undefined,
        rawDate: date.toISOString().split('T')[0],
        driver: {
          name: t.driver.name,
          phone: t.driver.phone,
          rating: t.driver.rating,
          trips: t._count.bookings,
        },
      }
    })

    return Response.json({ trips: formatted })
  } catch (error) {
    console.error('[GET /api/trips]', error)
    return Response.json({ error: 'Error al obtener los viajes.' }, { status: 500 })
  }
}

// POST /api/trips — crea un nuevo viaje
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      eventName,
      customEvent,
      venue,
      date,
      departureLocation,
      departureTime,
      availableSeats,
      price,
      category,
      notes,
      driverId,
    } = body

    if (!driverId) {
      return Response.json({ error: 'Se requiere autenticación.' }, { status: 401 })
    }

    // Solo conductores verificados pueden publicar viajes
    const driver = await prisma.user.findUnique({
      where: { id: driverId },
      select: { verificationStatus: true },
    })
    if (!driver) {
      return Response.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }
    if (driver.verificationStatus !== 'VERIFICADO') {
      return Response.json(
        { error: 'Debes verificar tu licencia o SOAT desde tu panel antes de publicar viajes.' },
        { status: 403 }
      )
    }

    const finalEventName =
      eventName === 'Otro evento...' ? customEvent : eventName

    if (!finalEventName || !venue || !date || !departureLocation || !departureTime || !price) {
      return Response.json({ error: 'Faltan campos obligatorios.' }, { status: 400 })
    }

    const seats = parseInt(availableSeats) || 3

    const trip = await prisma.trip.create({
      data: {
        eventName: finalEventName,
        venue,
        date: new Date(date),
        departureLocation,
        departureTime,
        availableSeats: seats,
        totalSeats: seats,
        price: parseFloat(price),
        category: category ?? 'Cultural',
        notes: notes || null,
        driverId,
      },
    })

    return Response.json({ trip }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/trips]', error)
    return Response.json({ error: 'Error al crear el viaje.' }, { status: 500 })
  }
}
