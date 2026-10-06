// Zona horaria de la plataforma: Colombia (UTC-05:00, sin horario de verano)
const CO_OFFSET_MS = -5 * 60 * 60 * 1000

/** Fecha de hoy en Colombia, como medianoche UTC de ese día calendario (misma convención que Trip.date). */
export function todayInColombia(now: Date = new Date()): Date {
  const shifted = new Date(now.getTime() + CO_OFFSET_MS)
  return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()))
}

/** Construye una fecha (medianoche UTC) validando que el día calendario exista. */
export function makeCalendarDate(year: number, month: number, day: number): Date | null {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const d = new Date(Date.UTC(year, month - 1, day))
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d : null
}

export function formatDateCo(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, '0')
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${date.getUTCFullYear()}`
}
