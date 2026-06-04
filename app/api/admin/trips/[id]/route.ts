import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'
import type { NextRequest } from 'next/server'

// PATCH /api/admin/trips/:id — el admin puede editar cualquier viaje
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/trips/[id]'>
) {
  try {
    const { id } = await ctx.params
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
    } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const existing = await prisma.trip.findUnique({ where: { id } })
    if (!existing) {
      return Response.json({ error: 'Viaje no encontrado.' }, { status: 404 })
    }

    const updated = await prisma.trip.update({
      where: { id },
      data: {
        ...(eventName        && { eventName }),
        ...(venue            && { venue }),
        ...(date             && { date: new Date(date) }),
        ...(departureLocation && { departureLocation }),
        ...(departureTime    && { departureTime }),
        ...(availableSeats   && { availableSeats: parseInt(availableSeats) }),
        ...(price            && { price: parseFloat(price) }),
        ...(category         && { category }),
        notes: notes ?? existing.notes,
      },
      include: {
        driver: { select: { name: true, email: true } },
        _count: { select: { bookings: true } },
      },
    })

    const d = new Date(updated.date)
    const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

    return Response.json({
      trip: {
        id: updated.id,
        eventName: updated.eventName,
        venue: updated.venue,
        date: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
        rawDate: d.toISOString().split('T')[0],
        departureLocation: updated.departureLocation,
        departureTime: updated.departureTime,
        price: updated.price,
        availableSeats: updated.availableSeats,
        totalSeats: updated.totalSeats,
        category: updated.category,
        driverName: updated.driver.name,
        driverEmail: updated.driver.email,
        bookingsCount: updated._count.bookings,
        createdAt: updated.createdAt.toISOString(),
      },
    })
  } catch (error) {
    console.error('[PATCH /api/admin/trips/:id]', error)
    return Response.json({ error: 'Error al actualizar el viaje.' }, { status: 500 })
  }
}

// DELETE /api/admin/trips/:id — moderación: eliminar cualquier viaje
export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/trips/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const trip = await prisma.trip.findUnique({ where: { id } })
    if (!trip) {
      return Response.json({ error: 'Viaje no encontrado.' }, { status: 404 })
    }

    await prisma.$transaction([
      prisma.booking.deleteMany({ where: { tripId: id } }),
      prisma.trip.delete({ where: { id } }),
    ])

    return Response.json({ ok: true })
  } catch (error) {
    console.error('[DELETE /api/admin/trips/:id]', error)
    return Response.json({ error: 'Error al eliminar el viaje.' }, { status: 500 })
  }
}
