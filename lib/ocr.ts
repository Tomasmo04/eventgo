import { tmpdir } from 'node:os'
import Tesseract from 'tesseract.js'
import { makeCalendarDate } from '@/lib/date-co'

export type OcrEngine = 'TESSERACT'

export interface OcrInput {
  buffer: Buffer
  fileName: string
  mimeType: string
}

export interface OcrResult {
  engine: OcrEngine
  /** Fecha de vencimiento detectada (medianoche UTC del día calendario) o null si no se encontró. */
  expiryDate: Date | null
  /** Texto plano reconocido en la imagen (vacío si no se pudo leer). */
  rawText?: string
}

/**
 * Reconoce el texto de la imagen localmente con Tesseract (español + inglés) y busca la fecha de vencimiento.
 * Nunca lanza: si la imagen no se puede leer o no contiene texto, devuelve expiryDate = null.
 */
export async function extractExpiryDate({ buffer }: OcrInput): Promise<OcrResult> {
  try {
    // Los modelos de idioma se descargan la primera vez; se cachean en el directorio temporal
    // porque el sistema de archivos de Vercel solo permite escribir ahí.
    // errorHandler es imprescindible: sin él, tesseract.js lanza el error del worker como excepción
    // no capturada (además de rechazar la promesa) y tumba el proceso del servidor con una imagen corrupta.
    const { data } = await Tesseract.recognize(buffer, 'spa+eng', {
      cachePath: tmpdir(),
      errorHandler: () => {},
    })
    const rawText = data.text ?? ''
    return { engine: 'TESSERACT', expiryDate: findExpiryDate(rawText), rawText }
  } catch (error) {
    console.error('[ocr] No se pudo leer la imagen', error)
    return { engine: 'TESSERACT', expiryDate: null }
  }
}

// ───────────────────────── Parseo de fechas ─────────────────────────

const MONTHS: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12,
}

const EXPIRY_KEYWORDS = /venc|vigen|expir|expira|v[aá]lid[oa]?\s+hasta|hasta|exp\b/i

function stripAccents(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

function parseDatesInLine(line: string): Date[] {
  const text = stripAccents(line.toLowerCase())
  const found: Date[] = []

  // yyyy-mm-dd | yyyy/mm/dd
  for (const m of text.matchAll(/\b(\d{4})[/\-. ](\d{1,2})[/\-. ](\d{1,2})\b/g)) {
    const d = makeCalendarDate(+m[1], +m[2], +m[3])
    if (d) found.push(d)
  }
  // dd/mm/yyyy (formato colombiano, día primero). Si el "mes" es > 12 se interpreta como mm/dd.
  for (const m of text.matchAll(/\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\b/g)) {
    const d = makeCalendarDate(+m[3], +m[2], +m[1]) ?? makeCalendarDate(+m[3], +m[1], +m[2])
    if (d) found.push(d)
  }
  // 15 oct 2026 | 15 de octubre de 2026
  for (const m of text.matchAll(/\b(\d{1,2})\s*(?:de\s+)?([a-z]{3,10})\.?\s*(?:de\s+)?(\d{4})\b/g)) {
    const month = MONTHS[m[2].slice(0, 3)]
    const d = month ? makeCalendarDate(+m[3], month, +m[1]) : null
    if (d) found.push(d)
  }
  return found
}

/**
 * Busca la fecha de vencimiento en el texto del documento: prioriza fechas que estén junto a
 * palabras como "vence"/"vigencia"/"hasta"; si no hay, usa la fecha más lejana encontrada.
 */
export function findExpiryDate(text: string): Date | null {
  const lines = text.split(/\r?\n/)
  const labelled: Date[] = []
  const all: Date[] = []

  lines.forEach((line, i) => {
    const dates = parseDatesInLine(line)
    if (dates.length === 0) return
    all.push(...dates)
    if (EXPIRY_KEYWORDS.test(stripAccents(line)) || (i > 0 && EXPIRY_KEYWORDS.test(stripAccents(lines[i - 1])))) {
      labelled.push(...dates)
    }
  })

  const pool = labelled.length > 0 ? labelled : all
  if (pool.length === 0) return null
  return pool.reduce((latest, d) => (d.getTime() > latest.getTime() ? d : latest))
}
