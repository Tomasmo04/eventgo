'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-1 text-xl font-bold tracking-tight">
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
          <Link
            href="/perfil"
            className="ml-2 px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-500 transition-colors"
          >
            Mi Perfil
          </Link>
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
          <Link
            href="/buscar"
            onClick={() => setMenuOpen(false)}
            className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
          >
            Buscar Viaje
          </Link>
          <Link
            href="/publicar"
            onClick={() => setMenuOpen(false)}
            className="px-4 py-3 text-sm font-medium text-zinc-300 rounded-lg hover:text-white hover:bg-zinc-800 transition-colors"
          >
            Publicar Viaje
          </Link>
          <Link
            href="/perfil"
            onClick={() => setMenuOpen(false)}
            className="px-4 py-3 text-sm font-semibold text-violet-400 rounded-lg hover:text-violet-300 hover:bg-zinc-800 transition-colors"
          >
            Mi Perfil
          </Link>
        </nav>
      )}
    </header>
  )
}
