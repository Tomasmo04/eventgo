'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, UploadCloud, X } from 'lucide-react'
import type { VerificationStatus } from '@/lib/auth-context'

interface DriverVerificationProps {
  userId: string
  /** Se invoca cuando el servidor informa un estado/rol (carga inicial y tras cada solicitud). */
  onStatusChange?: (status: VerificationStatus, role: 'conductor' | 'pasajero') => void
}

type DocumentType = 'LICENCIA' | 'SOAT'

interface Feedback {
  type: 'success' | 'error'
  message: string
}

const MAX_BYTES = 4 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png']

const DOCUMENT_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: 'LICENCIA', label: 'Licencia de Conducción' },
  { value: 'SOAT', label: 'SOAT' },
]

const STATUS_BADGE: Record<VerificationStatus, { label: string; className: string }> = {
  NO_SOLICITADO: { label: 'Sin verificar', className: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30' },
  PENDIENTE: { label: 'En revisión', className: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30' },
  VERIFICADO: { label: 'Conductor verificado', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  RECHAZADO: { label: 'Solicitud rechazada', className: 'bg-red-500/15 text-red-300 border-red-500/30' },
}

export default function DriverVerification({ userId, onStatusChange }: DriverVerificationProps) {
  const [status, setStatus] = useState<VerificationStatus | null>(null)
  const [lastRejection, setLastRejection] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)

  const [documentType, setDocumentType] = useState<DocumentType>('LICENCIA')
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Estado actual desde el servidor
  const loadStatus = useCallback(async () => {
    setStatusError(null)
    try {
      const res = await fetch(`/api/driver/verify?userId=${encodeURIComponent(userId)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'No se pudo consultar tu estado de verificación.')
      setStatus(data.verificationStatus)
      const rejected = (data.validations ?? []).find((v: { status: string }) => v.status === 'RECHAZADO')
      setLastRejection(data.verificationStatus === 'RECHAZADO' ? rejected?.rejectionReason ?? null : null)
      onStatusChange?.(data.verificationStatus, data.role)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'No se pudo consultar tu estado de verificación.')
    }
    // onStatusChange se omite a propósito: solo debe recargarse al cambiar de usuario
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  // Vista previa de la imagen seleccionada
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function selectFile(selected: File | undefined | null) {
    if (!selected) return
    setFeedback(null)
    if (!ACCEPTED.includes(selected.type)) {
      setFeedback({ type: 'error', message: 'El documento debe ser una imagen JPG o PNG.' })
      return
    }
    if (selected.size > MAX_BYTES) {
      setFeedback({ type: 'error', message: 'La imagen supera el tamaño máximo de 4 MB.' })
      return
    }
    setFile(selected)
  }

  function clearFile() {
    setFile(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      setFeedback({ type: 'error', message: 'Adjunta la fotografía del documento.' })
      return
    }

    setSubmitting(true)
    setFeedback(null)
    try {
      const body = new FormData()
      body.append('userId', userId)
      body.append('documentType', documentType)
      body.append('file', file)

      const res = await fetch('/api/driver/verify', { method: 'POST', body })
      const data = await res.json()

      if (data.verificationStatus) {
        setStatus(data.verificationStatus)
        onStatusChange?.(data.verificationStatus, data.role)
      }

      if (res.ok) {
        setLastRejection(null)
        setFeedback({ type: 'success', message: data.message })
        clearFile()
      } else {
        setLastRejection(data.error ?? null)
        setFeedback({ type: 'error', message: data.error ?? 'No se pudo verificar el documento.' })
      }
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo conectar al servidor.' })
    } finally {
      setSubmitting(false)
    }
  }

  const badge = status ? STATUS_BADGE[status] : null
  const verified = status === 'VERIFICADO'

  return (
    <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <p className="text-sm text-zinc-400">
          Sube tu licencia de conducción o tu SOAT vigente para poder publicar viajes.
        </p>
        {badge ? (
          <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.className}`}>
            {badge.label}
          </span>
        ) : (
          !statusError && <Loader2 className="w-4 h-4 shrink-0 animate-spin text-zinc-500" />
        )}
      </div>

      {statusError && (
        <div className="flex items-center justify-between gap-3 mb-4 text-sm text-red-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {statusError}
          </span>
          <button onClick={loadStatus} className="text-zinc-300 hover:text-white underline underline-offset-2">
            Reintentar
          </button>
        </div>
      )}

      {/* Ya verificado: formulario bloqueado */}
      {verified ? (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
          <div>
            {feedback?.type === 'success' && (
              <p className="text-sm text-emerald-300 mb-1">{feedback.message}</p>
            )}
            <p className="text-sm font-semibold text-emerald-300">¡Felicitaciones, ya eres conductor verificado!</p>
            <p className="text-sm text-emerald-200/80 mt-1">Ya tienes habilitada la creación de viajes.</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {status === 'RECHAZADO' && lastRejection && !feedback && (
            <p className="flex items-start gap-2 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              Tu última solicitud fue rechazada: {lastRejection} Puedes intentarlo de nuevo.
            </p>
          )}

          <div>
            <label htmlFor="documentType" className="block text-sm font-medium text-zinc-300 mb-1.5">
              Tipo de documento
            </label>
            <select
              id="documentType"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              disabled={submitting}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
            >
              {DOCUMENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Zona de carga / vista previa */}
          {previewUrl ? (
            <div className="relative rounded-xl border border-zinc-800 bg-zinc-950 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Vista previa del documento" className="mx-auto max-h-64 rounded-lg object-contain" />
              <button
                type="button"
                onClick={clearFile}
                disabled={submitting}
                aria-label="Quitar imagen"
                className="absolute top-3 right-3 p-1.5 rounded-full bg-zinc-900/90 text-zinc-300 hover:text-white disabled:opacity-40"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="mt-2 text-center text-xs text-zinc-500 truncate">{file?.name}</p>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                selectFile(e.dataTransfer.files?.[0])
              }}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-10 text-center cursor-pointer transition-colors ${
                dragging ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-700 hover:border-zinc-500'
              }`}
            >
              <UploadCloud className="w-8 h-8 text-zinc-500" />
              <p className="text-sm text-zinc-300">Arrastra la foto aquí o haz clic para seleccionarla</p>
              <p className="text-xs text-zinc-500">JPG o PNG, máximo 4 MB</p>
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => selectFile(e.target.files?.[0])}
          />

          {/* Resultado */}
          {feedback && (
            <div
              role="alert"
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                feedback.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <p>{feedback.message}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !file}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analizando documento con IA...
              </>
            ) : (
              'Solicitar Verificación'
            )}
          </button>
        </form>
      )}
    </div>
  )
}
