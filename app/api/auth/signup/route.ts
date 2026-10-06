import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: Request) {
  try {
    const { name, email, phone, role, password } = await request.json()

    // Validar campos requeridos
    if (!name || !email || !phone || !role || !password) {
      return Response.json({ error: 'Todos los campos son obligatorios.' }, { status: 400 })
    }

    // Regla de negocio: solo correos institucionales @elpoli.edu.co
    if (!email.endsWith('@elpoli.edu.co')) {
      return Response.json(
        { error: 'Solo se permiten correos institucionales @elpoli.edu.co' },
        { status: 400 }
      )
    }

    // Verificar si el correo ya existe
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return Response.json({ error: 'Este correo ya está registrado.' }, { status: 409 })
    }

    // Hashear contraseña antes de guardar
    const hashedPassword = await bcrypt.hash(password, 10)

    // Mapear rol al ENUM de Prisma
    const prismaRole = role === 'conductor' ? 'CONDUCTOR' : 'PASAJERO'

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        role: prismaRole,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isAdmin: true,
        verificationStatus: true,
      },
    })

    return Response.json({
      user: { ...user, role: user.role.toLowerCase(), isAdmin: user.isAdmin },
    }, { status: 201 })
  } catch (error) {
    console.error('[signup]', error)
    return Response.json({ error: 'Error interno del servidor.' }, { status: 500 })
  }
}
