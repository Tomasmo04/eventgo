import { createHash } from 'node:crypto'
import { prisma } from '@/lib/prisma'
import { extractExpiryDate } from '@/lib/ocr'
import { formatDateCo, todayInColombia } from '@/lib/date-co'

const MAX_FILE_BYTES = 4 * 1024 * 1024 // Vercel limita el cuerpo de una función a ~4.5 MB
const ALLOWED_MIME = ['image/jpeg', 'image/png'] // formatos que acepta Textract
const DOCUMENT_TYPES = ['LICENCIA', 'SOAT'] as const
type DocumentType = (typeof DOCUMENT_TYPES)[number]

// GET /api/driver/verify?userId=xxx — estado actual y últimos intentos
export async function GET(request: Request) {
  try {
    const userId = new URL(request.url).searchParams.get('userId')?.trim()
    if (!userId) {
      return Response.json({ error: 'Se requiere userId.' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        verificationStatus: true,
        role: true,
        documentValidations: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            documentType: true,
            status: true,
            extractedDate: true,
            rejectionReason: true,
            createdAt: true,
          },
        },
      },
    })
    if (!user) {
      return Response.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }

    return Response.json({
      verificationStatus: user.verificationStatus,
      role: user.role.toLowerCase(),
      validations: user.documentValidations,
    })
  } catch (error) {
    console.error('[GET /api/driver/verify]', error)
    return Response.json({ error: 'Error al consultar la verificación.' }, { status: 500 })
  }
}

// POST /api/driver/verify — FormData: userId, documentType ("LICENCIA" | "SOAT"), file (imagen)
export async function POST(request: Request) {
  try {
    let form: FormData
    try {
      form = await request.formData()
    } catch {
      return Response.json({ error: 'La solicitud debe enviarse como multipart/form-data.' }, { status: 400 })
    }

    const userId = String(form.get('userId') ?? '').trim()
    const documentType = String(form.get('documentType') ?? '').trim().toUpperCase()
    const file = form.get('file')

    if (!userId) {
      return Response.json({ error: 'Se requiere userId.' }, { status: 400 })
    }
    if (!DOCUMENT_TYPES.includes(documentType as DocumentType)) {
      return Response.json({ error: 'documentType debe ser LICENCIA o SOAT.' }, { status: 400 })
    }
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: 'Adjunta la fotografía del documento.' }, { status: 400 })
    }
    if (!ALLOWED_MIME.includes(file.type)) {
      return Response.json({ error: 'El documento debe ser una imagen JPG o PNG.' }, { status: 415 })
    }
    if (file.size > MAX_FILE_BYTES) {
      return Response.json({ error: 'La imagen supera el tamaño máximo de 4 MB.' }, { status: 413 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, verificationStatus: true },
    })
    if (!user) {
      return Response.json({ error: 'Usuario no encontrado.' }, { status: 404 })
    }
    if (user.verificationStatus === 'VERIFICADO') {
      return Response.json({ error: 'Ya eres un conductor verificado.' }, { status: 409 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // ── OCR / IA: extraer la fecha de vencimiento ──
    // (nunca lanza: una imagen ilegible resulta en expiryDate = null y se rechaza más abajo)
    const ocr = await extractExpiryDate({ buffer, fileName: file.name, mimeType: file.type })

    // ── Validación temporal (fecha de hoy en Colombia, UTC-05:00) ──
    const today = todayInColombia()
    const { expiryDate } = ocr

    let approved = false
    let rejectionReason: string | null = null
    if (!expiryDate) {
      rejectionReason = 'No se pudo detectar una fecha de vencimiento legible en el documento.'
    } else if (expiryDate.getTime() <= today.getTime()) {
      rejectionReason = `El documento se encuentra vencido (vencimiento: ${formatDateCo(expiryDate)}).`
    } else {
      approved = true
    }

    // Aún no hay almacenamiento de archivos: se guarda una referencia (hash del contenido + nombre), no la imagen.
    const safeName = file.name.replace(/[^\w.\-]/g, '_').slice(0, 80)
    const documentUrl = `pending-storage://${createHash('sha256').update(buffer).digest('hex')}/${safeName}`

    const [validation, updatedUser] = await prisma.$transaction([
      prisma.documentValidation.create({
        data: {
          userId,
          documentType: documentType as DocumentType,
          documentUrl,
          extractedDate: expiryDate,
          status: approved ? 'APROBADO' : 'RECHAZADO',
          rejectionReason,
        },
      }),
      prisma.user.update({
        where: { id: userId },
        data: approved
          ? { verificationStatus: 'VERIFICADO', role: 'CONDUCTOR' }
          : { verificationStatus: 'RECHAZADO' },
        select: { verificationStatus: true, role: true },
      }),
    ])

    const payload = {
      engine: ocr.engine,
      verificationStatus: updatedUser.verificationStatus,
      role: updatedUser.role.toLowerCase(),
      validation: {
        id: validation.id,
        documentType: validation.documentType,
        status: validation.status,
        extractedDate: validation.extractedDate,
        rejectionReason: validation.rejectionReason,
      },
    }

    if (approved) {
      return Response.json({ ...payload, message: '¡Documento válido! Ahora eres conductor verificado.' })
    }
    return Response.json({ ...payload, error: rejectionReason }, { status: 422 })
  } catch (error) {
    console.error('[POST /api/driver/verify]', error)
    return Response.json({ error: 'Error interno al verificar el documento.' }, { status: 500 })
  }
}
