import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'
import type { NextRequest } from 'next/server'

// PATCH /api/admin/bookings/:id — cambiar estado (CONFIRMADO ↔ CANCELADO)
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/bookings/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId, status } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    if (status !== 'CONFIRMADO' && status !== 'CANCELADO') {
      return Response.json({ error: 'Estado inválido.' }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({ where: { id } })
    if (!booking) {
      return Response.json({ error: 'Reserva no encontrada.' }, { status: 404 })
    }

    // Si se cancela, devolver el cupo al viaje
    if (status === 'CANCELADO' && booking.status === 'CONFIRMADO') {
      await prisma.$transaction([
        prisma.booking.update({ where: { id }, data: { status: 'CANCELADO' } }),
        prisma.trip.update({
          where: { id: booking.tripId },
          data: { availableSeats: { increment: 1 } },
        }),
      ])
    } else if (status === 'CONFIRMADO' && booking.status === 'CANCELADO') {
      await prisma.$transaction([
        prisma.booking.update({ where: { id }, data: { status: 'CONFIRMADO' } }),
        prisma.trip.update({
          where: { id: booking.tripId },
          data: { availableSeats: { decrement: 1 } },
        }),
      ])
    }

    return Response.json({ ok: true, status })
  } catch (error) {
    console.error('[PATCH /api/admin/bookings/:id]', error)
    return Response.json({ error: 'Error al actualizar la reserva.' }, { status: 500 })
  }
}

// DELETE /api/admin/bookings/:id — eliminar reserva y restituir cupo
export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/bookings/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const booking = await prisma.booking.findUnique({ where: { id } })
    if (!booking) {
      return Response.json({ error: 'Reserva no encontrada.' }, { status: 404 })
    }

    await prisma.$transaction([
      prisma.booking.delete({ where: { id } }),
      // Solo reintegrar cupo si la reserva estaba confirmada
      ...(booking.status === 'CONFIRMADO'
        ? [prisma.trip.update({ where: { id: booking.tripId }, data: { availableSeats: { increment: 1 } } })]
        : []),
    ])

    return Response.json({ ok: true })
  } catch (error) {
    console.error('[DELETE /api/admin/bookings/:id]', error)
    return Response.json({ error: 'Error al eliminar la reserva.' }, { status: 500 })
  }
}
