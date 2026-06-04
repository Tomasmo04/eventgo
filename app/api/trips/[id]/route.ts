import { prisma } from '@/lib/prisma'
import type { NextRequest } from 'next/server'

function formatTrip(t: {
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
  const d = new Date(t.date)
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

  return {
    id: t.id,
    eventName: t.eventName,
    venue: t.venue,
    date: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
    day: days[d.getDay()],
    rawDate: d.toISOString().split('T')[0],
    departureLocation: t.departureLocation,
    departureTime: t.departureTime,
    price: t.price,
    availableSeats: t.availableSeats,
    totalSeats: t.totalSeats,
    category: t.category,
    notes: t.notes ?? undefined,
    driver: {
      name: t.driver.name,
      phone: t.driver.phone,
      rating: t.driver.rating,
      trips: t._count.bookings,
    },
  }
}

// PATCH /api/trips/:id — editar viaje (solo el conductor dueño)
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<'/api/trips/[id]'>
) {
  try {
    const { id } = await ctx.params
    const body = await request.json()
    const {
      requesterId,
      eventName,
      venue,
      date,
      departureLocation,
      departureTime,
      availableSeats,
      price,
      category,
      notes,
    } = body

    if (!requesterId) {
      return Response.json({ error: 'No autorizado.' }, { status: 401 })
    }

    // Verificar que el viaje existe
    const existing = await prisma.trip.findUnique({ where: { id } })
    if (!existing) {
      return Response.json({ error: 'Viaje no encontrado.' }, { status: 404 })
    }

    // Validar que quien edita es el conductor dueño del viaje
    if (existing.driverId !== requesterId) {
      return Response.json(
        { error: 'No tienes permiso para editar este viaje.' },
        { status: 403 }
      )
    }

    const updated = await prisma.trip.update({
      where: { id },
      data: {
        ...(eventName && { eventName }),
        ...(venue && { venue }),
        ...(date && { date: new Date(date) }),
        ...(departureLocation && { departureLocation }),
        ...(departureTime && { departureTime }),
        ...(availableSeats && { availableSeats: parseInt(availableSeats) }),
        ...(price && { price: parseFloat(price) }),
        ...(category && { category }),
        notes: notes || null,
      },
      include: {
        driver: { select: { name: true, phone: true, rating: true } },
        _count: { select: { bookings: true } },
      },
    })

    return Response.json({ trip: formatTrip(updated) })
  } catch (error) {
    console.error('[PATCH /api/trips/:id]', error)
    return Response.json({ error: 'Error al actualizar el viaje.' }, { status: 500 })
  }
}

// DELETE /api/trips/:id — eliminar viaje (solo el conductor dueño)
export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<'/api/trips/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId } = await request.json()

    if (!requesterId) {
      return Response.json({ error: 'No autorizado.' }, { status: 401 })
    }

    const existing = await prisma.trip.findUnique({ where: { id } })
    if (!existing) {
      return Response.json({ error: 'Viaje no encontrado.' }, { status: 404 })
    }

    // Validar que quien elimina es el conductor dueño del viaje
    if (existing.driverId !== requesterId) {
      return Response.json(
        { error: 'No tienes permiso para eliminar este viaje.' },
        { status: 403 }
      )
    }

    // Eliminar reservas primero (FK constraint) y luego el viaje en transacción
    await prisma.$transaction([
      prisma.booking.deleteMany({ where: { tripId: id } }),
      prisma.trip.delete({ where: { id } }),
    ])

    return Response.json({ ok: true })
  } catch (error) {
    console.error('[DELETE /api/trips/:id]', error)
    return Response.json({ error: 'Error al eliminar el viaje.' }, { status: 500 })
  }
}
