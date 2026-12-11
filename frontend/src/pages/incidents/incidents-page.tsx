import { useSearchParams } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { PlaceholderPage } from '../placeholder-page'

export function IncidentsPage() {
  const [searchParams] = useSearchParams()
  const code = searchParams.get('codigo')

  return (
    <PlaceholderPage
      title="Incidencias"
      phase="Fase 2"
      icon={ClipboardList}
      description="Aquí vivirá el CRUD completo de incidencias: registro, edición, cambios de estado con historial, asignación de dependencias y responsables, evidencias, búsqueda, filtros y paginación."
    >
      {code && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
          Incidencia seleccionada: {code} · el detalle estará disponible en la
          Fase 2.
        </p>
      )}
    </PlaceholderPage>
  )
}
