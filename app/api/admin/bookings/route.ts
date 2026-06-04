import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'

// GET /api/admin/bookings?requesterId=xxx — todas las reservas del sistema
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    if (!(await validateAdmin(searchParams.get('requesterId')))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const bookings = await prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        trip: { select: { eventName: true, date: true, venue: true } },
        passenger: { select: { name: true, email: true } },
      },
    })

    const formatted = bookings.map((b: typeof bookings[number]) => {
      const d = new Date(b.trip.date)
      const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
      return {
        id: b.id,
        status: b.status,
        createdAt: b.createdAt.toISOString(),
        tripId: b.tripId,
        tripName: b.trip.eventName,
        tripDate: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
        tripVenue: b.trip.venue,
        passengerId: b.passengerId,
        passengerName: b.passenger.name,
        passengerEmail: b.passenger.email,
      }
    })

    return Response.json({ bookings: formatted })
  } catch (error) {
    console.error('[GET /api/admin/bookings]', error)
    return Response.json({ error: 'Error al obtener reservas.' }, { status: 500 })
  }
}
