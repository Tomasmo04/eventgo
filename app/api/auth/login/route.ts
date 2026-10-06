import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return Response.json({ error: 'Correo y contraseña son obligatorios.' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user) {
      return Response.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 })
    }

    const passwordMatch = await bcrypt.compare(password, user.password)
    if (!passwordMatch) {
      return Response.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 })
    }

    return Response.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.toLowerCase(),
        isAdmin: user.isAdmin,
        verificationStatus: user.verificationStatus,
      },
    })
  } catch (error) {
    console.error('[login]', error)
    return Response.json({ error: 'Error interno del servidor.' }, { status: 500 })
  }
}
