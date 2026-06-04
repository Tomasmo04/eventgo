import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'
import type { NextRequest } from 'next/server'

// PATCH /api/admin/users/:id — cambiar rol o isAdmin
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/users/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId, role, isAdmin } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    // Evitar que el admin se quite sus propios permisos
    if (id === requesterId && isAdmin === false) {
      return Response.json(
        { error: 'No puedes quitarte los permisos de administrador.' },
        { status: 400 }
      )
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(role !== undefined && { role: role.toUpperCase() }),
        ...(isAdmin !== undefined && { isAdmin }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isAdmin: true,
        _count: { select: { trips: true, bookings: true } },
      },
    })

    return Response.json({ user: updated })
  } catch (error) {
    console.error('[PATCH /api/admin/users/:id]', error)
    return Response.json({ error: 'Error al actualizar usuario.' }, { status: 500 })
  }
}

// DELETE /api/admin/users/:id — eliminar usuario y todos sus datos
export async function DELETE(
  request: NextRequest,
  ctx: RouteContext<'/api/admin/users/[id]'>
) {
  try {
    const { id } = await ctx.params
    const { requesterId } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    if (id === requesterId) {
      return Response.json({ error: 'No puedes eliminar tu propia cuenta.' }, { status: 400 })
    }

    // Obtener los viajes del usuario para eliminar sus reservas en cascada
    const userTrips = await prisma.trip.findMany({
      where: { driverId: id },
      select: { id: true },
    })
    const tripIds = userTrips.map((t: typeof userTrips[number]) => t.id)

    await prisma.$transaction([
      // 1. Reservas donde es pasajero
      prisma.booking.deleteMany({ where: { passengerId: id } }),
      // 2. Reservas de los viajes que publicó
      prisma.booking.deleteMany({ where: { tripId: { in: tripIds } } }),
      // 3. Sus viajes publicados
      prisma.trip.deleteMany({ where: { driverId: id } }),
      // 4. El usuario
      prisma.user.delete({ where: { id } }),
    ])

    return Response.json({ ok: true })
  } catch (error) {
    console.error('[DELETE /api/admin/users/:id]', error)
    return Response.json({ error: 'Error al eliminar usuario.' }, { status: 500 })
  }
}
