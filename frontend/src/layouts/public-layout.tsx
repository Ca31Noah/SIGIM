import { Link, Outlet } from 'react-router-dom'
import { Building2, ShieldCheck } from 'lucide-react'
import { institution } from '../config/institution'

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-900 text-accent-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-brand-900">
              {institution.entityName}
            </p>
            <p className="text-[11px] text-slate-500">
              {institution.systemFullName}
            </p>
          </div>
          <Link
            to="/admin"
            className="ml-auto hidden items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 sm:flex"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Acceso funcionarios
          </Link>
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
