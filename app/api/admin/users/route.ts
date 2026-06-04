import { prisma } from '@/lib/prisma'
import { validateAdmin } from '@/lib/admin-guard'
import bcrypt from 'bcryptjs'

// GET /api/admin/users?requesterId=xxx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    if (!(await validateAdmin(searchParams.get('requesterId')))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, email: true, phone: true,
        role: true, isAdmin: true, createdAt: true,
        _count: { select: { trips: true, bookings: true } },
      },
    })

    return Response.json({ users })
  } catch (error) {
    console.error('[GET /api/admin/users]', error)
    return Response.json({ error: 'Error al obtener usuarios.' }, { status: 500 })
  }
}

// POST /api/admin/users — el admin crea un usuario sin restricción de dominio
export async function POST(request: Request) {
  try {
    const { requesterId, name, email, phone, role, password, isAdmin } = await request.json()

    if (!(await validateAdmin(requesterId))) {
      return Response.json({ error: 'Acceso denegado.' }, { status: 403 })
    }

    if (!name || !email || !phone || !role || !password) {
      return Response.json({ error: 'Todos los campos son obligatorios.' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return Response.json({ error: 'Este correo ya está registrado.' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const prismaRole = role.toUpperCase() as 'CONDUCTOR' | 'PASAJERO'

    const user = await prisma.user.create({
      data: { name, email, phone, role: prismaRole, password: hashedPassword, isAdmin: !!isAdmin },
      select: {
        id: true, name: true, email: true, phone: true,
        role: true, isAdmin: true, createdAt: true,
        _count: { select: { trips: true, bookings: true } },
      },
    })

    return Response.json({ user }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/users]', error)
    return Response.json({ error: 'Error al crear el usuario.' }, { status: 500 })
  }
}
