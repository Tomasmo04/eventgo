'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { User, LogOut, Car, Users, ShieldCheck } from 'lucide-react'

export default function Navbar() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const close = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-50 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-1 text-xl font-bold tracking-tight" onClick={close}>
          <span className="text-white">Event</span>
          <span className="text-violet-500">Go</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            href="/buscar"
            className="px-4 py-2 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
          >
            Buscar Viaje
          </Link>
          <Link
            href="/publicar"
            className="px-4 py-2 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
          >
            Publicar Viaje
          </Link>

          {user ? (
            <div className="ml-2 flex items-center gap-2">
              {/* Badge admin o rol */}
              {user.isAdmin ? (
                <Link href="/admin" className="flex items-center gap-1 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-full hover:bg-amber-500/25 transition-colors">
                  <ShieldCheck className="w-3 h-3" /> Admin
                </Link>
              ) : (
                <span className="flex items-center gap-1 text-xs font-medium text-zinc-400 bg-zinc-800 px-2.5 py-1 rounded-full">
                  {user.role === 'conductor'
                    ? <><Car className="w-3 h-3 text-violet-400" /> Conductor</>
                    : <><Users className="w-3 h-3 text-emerald-400" /> Pasajero</>
                  }
                </span>
              )}
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <User className="w-4 h-4" />
                {user.name.split(' ')[0]}
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-zinc-500 rounded-lg hover:text-red-400 hover:bg-zinc-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Link
                href="/auth/login"
                className="px-4 py-2 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/auth/signup"
                className="px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-500 transition-colors"
              >
                Registrarse
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Abrir menú"
          className="md:hidden flex flex-col justify-center items-center w-9 h-9 gap-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <span className={`block h-0.5 w-5 bg-zinc-300 transition-transform duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`block h-0.5 w-5 bg-zinc-300 transition-opacity duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
          <span className={`block h-0.5 w-5 bg-zinc-300 transition-transform duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <nav className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-3 flex flex-col gap-1">
          <Link href="/buscar" onClick={close} className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors">
            Buscar Viaje
          </Link>
          <Link href="/publicar" onClick={close} className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors">
            Publicar Viaje
          </Link>

          {user ? (
            <>
              <Link href="/dashboard" onClick={close} className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors flex items-center gap-2">
                <User className="w-4 h-4" /> Mi perfil ({user.name.split(' ')[0]})
              </Link>
              <button
                onClick={() => { logout(); close() }}
                className="px-4 py-3 text-sm font-medium text-red-400 rounded-lg hover:bg-zinc-800 transition-colors text-left flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" onClick={close} className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors">
                Iniciar sesión
              </Link>
              <Link href="/auth/signup" onClick={close} className="px-4 py-3 text-sm font-semibold text-violet-400 rounded-lg hover:text-violet-300 hover:bg-zinc-800 transition-colors">
                Registrarse
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  )
}
