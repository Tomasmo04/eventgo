'use client'

import { createContext, useContext, useState, useEffect } from 'react'

export type UserRole = 'conductor' | 'pasajero'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
}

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
  login: (email: string, password: string) => { ok: boolean; error?: string }
  signup: (data: SignupData) => { ok: boolean; error?: string }
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

// Usuarios de prueba precargados
const MOCK_USERS: (User & { password: string })[] = [
  {
    id: 'u1',
    name: 'Carlos Mejía',
    email: 'carlos@eafit.edu.co',
    phone: '300 123 4567',
    role: 'conductor',
    password: '123456',
  },
  {
    id: 'u2',
    name: 'Laura Ríos',
    email: 'laura@unal.edu.co',
    phone: '315 987 6543',
    role: 'pasajero',
    password: '123456',
  },
]

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Persistir sesión en localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('eventgo_user')
      if (stored) setUser(JSON.parse(stored))
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  function login(email: string, password: string) {
    const found = MOCK_USERS.find(
      (u) => u.email === email && u.password === password
    )
    if (!found) return { ok: false, error: 'Correo o contraseña incorrectos.' }
    const { password: _pw, ...userData } = found
    setUser(userData)
    localStorage.setItem('eventgo_user', JSON.stringify(userData))
    return { ok: true }
  }

  function signup(data: SignupData) {
    const exists = MOCK_USERS.find((u) => u.email === data.email)
    if (exists) return { ok: false, error: 'Este correo ya está registrado.' }
    const newUser: User = {
      id: `u${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
    }
    // En una app real esto iría al backend
    MOCK_USERS.push({ ...newUser, password: data.password })
    setUser(newUser)
    localStorage.setItem('eventgo_user', JSON.stringify(newUser))
    return { ok: true }
  }

  function logout() {
    setUser(null)
    localStorage.removeItem('eventgo_user')
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
