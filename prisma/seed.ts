import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  const email = 'admin@eventgo.com'
  const existing = await prisma.user.findUnique({ where: { email } })

  if (existing) {
    // Si ya existe, solo asegurar que tenga isAdmin = true
    await prisma.user.update({ where: { email }, data: { isAdmin: true } })
    console.log('✓ Usuario admin ya existía — isAdmin marcado como true.')
    return
  }

  const password = await bcrypt.hash('Admin123!', 10)

  await prisma.user.create({
    data: {
      name: 'Administrador EventGo',
      email,
      phone: '300 000 0000',
      role: 'PASAJERO',
      password,
      isAdmin: true,
    },
  })

  console.log('✓ Usuario administrador creado:')
  console.log('  📧 Email:    admin@eventgo.com')
  console.log('  🔑 Password: Admin123!')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
