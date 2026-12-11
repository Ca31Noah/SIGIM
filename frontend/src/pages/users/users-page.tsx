import { Users } from 'lucide-react'
import { PlaceholderPage } from '../placeholder-page'

export function UsersPage() {
  return (
    <PlaceholderPage
      title="Usuarios y roles"
      phase="Fase 2"
      icon={Users}
      description="Gestión de usuarios con roles Administrador, Supervisor, Operador/Funcionario y Consulta, con permisos aplicados en frontend y backend."
    />
  )
}
