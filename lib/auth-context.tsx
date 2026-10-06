'use client'

import { createContext, useContext, useState, useEffect } from 'react'

export type UserRole = 'conductor' | 'pasajero'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  isAdmin: boolean
  /** Ausente en sesiones guardadas antes de existir la verificación de conductores. */
  verificationStatus?: VerificationStatus
}

export type VerificationStatus = 'NO_SOLICITADO' | 'PENDIENTE' | 'VERIFICADO' | 'RECHAZADO'

interface SignupData {
  name: string
  email: string
  phone: string
  role: UserRole
  password: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  signup: (data: SignupData) => Promise<{ ok: boolean; error?: string }>
  logout: () => void
  /** Actualiza campos del usuario en memoria y en localStorage. */
  updateUser: (patch: Partial<User>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('eventgo_user')
      if (stored) setUser(JSON.parse(stored))
    } catch {
      // ignorar
    } finally {
      setLoading(false)
    }
  }, [])

  async function login(email: string, password: string) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) return { ok: false, error: data.error ?? 'Error al iniciar sesión.' }
      setUser(data.user)
      localStorage.setItem('eventgo_user', JSON.stringify(data.user))
      return { ok: true }
    } catch {
      return { ok: false, error: 'No se pudo conectar al servidor.' }
    }
  }

  async function signup(form: SignupData) {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) return { ok: false, error: data.error ?? 'Error al registrarse.' }
      setUser(data.user)
      localStorage.setItem('eventgo_user', JSON.stringify(data.user))
      return { ok: true }
    } catch {
      return { ok: false, error: 'No se pudo conectar al servidor.' }
    }
  }

  function logout() {
    setUser(null)
    localStorage.removeItem('eventgo_user')
  }

  function updateUser(patch: Partial<User>) {
    setUser((prev) => {
      if (!prev) return prev
      // Sin cambios reales no se crea un objeto nuevo (evita re-renders y refetchs en cascada)
      if ((Object.keys(patch) as (keyof User)[]).every((k) => prev[k] === patch[k])) return prev
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem('eventgo_user', JSON.stringify(next))
      } catch {
        // ignorar
      }
      return next
    })
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
