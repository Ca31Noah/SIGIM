import { useEffect, useRef, useState } from 'react'
import { Bell, ChevronDown, LogOut, Menu } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useAuth } from '../../contexts/auth-context'

interface TopbarProps {
  onOpenMenu: () => void
}

function initials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const { user, logout } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false)
        setNotificationsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
        onClick={onOpenMenu}
        aria-label="Abrir menú"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="hidden flex-col leading-tight sm:flex">
        <span className="text-[13px] font-semibold text-slate-800">
          Panel administrativo municipal
        </span>
        <span className="text-[11px] text-slate-500">
          Gestión integral de incidencias ciudadanas
        </span>
      </div>

      <div ref={containerRef} className="ml-auto flex items-center gap-1.5">
        <div className="relative">
          <button
            className={cn(
              'relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800',
              notificationsOpen && 'bg-slate-100 text-slate-800',
            )}
            onClick={() => {
              setNotificationsOpen((open) => !open)
              setProfileOpen(false)
            }}
            aria-label="Notificaciones"
          >
            <Bell className="h-[18px] w-[18px]" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <p className="text-sm font-semibold text-slate-800">
                Notificaciones
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                El centro de notificaciones se habilitará con el módulo de
                notificaciones (Fase 5). No hay notificaciones por mostrar.
              </p>
            </div>
          )}
        </div>

        <div className="mx-1 h-6 w-px bg-slate-200" />

        <div className="relative">
          <button
            className={cn(
              'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100',
              profileOpen && 'bg-slate-100',
            )}
            onClick={() => {
              setProfileOpen((open) => !open)
              setNotificationsOpen(false)
            }}
            aria-label="Menú de perfil"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-800 text-xs font-semibold text-white">
              {user ? initials(user.fullName) : '?'}
            </span>
            <span className="hidden text-left leading-tight md:block">
              <span className="block max-w-40 truncate text-[12px] font-semibold text-slate-800">
                {user?.fullName ?? 'Sin sesión'}
              </span>
              <span className="block text-[10px] capitalize text-slate-500">
                {user?.role?.toLowerCase() ?? ''}
                {user?.department ? ` · ${user.department}` : ''}
              </span>
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 md:block" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {user?.fullName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user?.email}
                </p>
              </div>
              <div className="p-1.5">
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  onClick={logout}
                >
                  <LogOut className="h-4 w-4" /> Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
