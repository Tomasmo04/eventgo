import { prisma } from '@/lib/prisma'

/**
 * Verifica en la base de datos que el usuario existe y tiene isAdmin = true.
 * Devuelve true si es admin, false en cualquier otro caso.
 */
export async function validateAdmin(requesterId: string | null | undefined): Promise<boolean> {
  if (!requesterId) return false
  const user = await prisma.user.findUnique({
    where: { id: requesterId },
    select: { isAdmin: true },
  })
  return user?.isAdmin ?? false
}
