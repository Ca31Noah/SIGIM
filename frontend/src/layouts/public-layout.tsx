import { Link, Outlet, useLocation } from 'react-router-dom'
import { Building2, FileSearch, Megaphone, ShieldCheck } from 'lucide-react'
import { institution } from '../config/institution'

export function PublicLayout() {
  const location = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link to="/reportar-incidencia" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-900 text-accent-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold text-brand-900">
                {institution.entityName}
              </p>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {institution.systemFullName}
              </p>
            </div>
          </Link>
          <nav className="ml-auto flex items-center gap-1">
            <Link
              to="/reportar-incidencia"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                location.pathname === '/reportar-incidencia'
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" /> Reportar
            </Link>
            <Link
              to="/consultar-reporte"
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                location.pathname === '/consultar-reporte'
                  ? 'bg-brand-50 text-brand-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileSearch className="h-3.5 w-3.5" /> Consultar
            </Link>
            <Link
              to="/admin"
              className="ml-1 hidden items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 sm:flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Funcionarios
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-400">
        {institution.entityName} · {institution.city}, {institution.province} ·{' '}
        {institution.country}
      </footer>
    </div>
  )
}
