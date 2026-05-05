import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-zinc-950 border-t border-zinc-800 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <span className="text-xl font-bold">
              <span className="text-white">Event</span>
              <span className="text-violet-500">Go</span>
            </span>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
              Carpooling para eventos urbanos en Medellín.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Plataforma</h3>
            <nav className="flex flex-col gap-2">
              <Link href="/buscar" className="text-sm text-zinc-400 hover:text-white transition-colors">
                Buscar Viaje
              </Link>
              <Link href="/publicar" className="text-sm text-zinc-400 hover:text-white transition-colors">
                Publicar Viaje
              </Link>
              <Link href="/eventos" className="text-sm text-zinc-400 hover:text-white transition-colors">
                Eventos Próximos
              </Link>
            </nav>
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500"></h3>
            <nav className="flex flex-col gap-2">
              <Link href="/terminos" className="text-sm text-zinc-400 hover:text-white transition-colors">
                
              </Link>
              <Link href="/privacidad" className="text-sm text-zinc-400 hover:text-white transition-colors">
                
              </Link>
              <Link href="/contacto" className="text-sm text-zinc-400 hover:text-white transition-colors">
                
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-xs text-zinc-600">© 2026 EventGo.</p>
          <p className="text-xs text-zinc-600">T.</p>
        </div>
      </div>
    </footer>
  )
}
