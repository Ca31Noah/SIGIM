import { SearchCheck } from 'lucide-react'
import { Badge } from '../../components/ui/badge'
import { Card, CardContent } from '../../components/ui/card'

export function TrackReportPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="text-center">
        <Badge variant="muted">Fase 3</Badge>
        <h1 className="mt-2 text-2xl font-bold text-slate-800">
          Consultar un reporte
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          La consulta ciudadana estará disponible en la Fase 3.
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <SearchCheck className="h-8 w-8 text-brand-600" />
          <p className="max-w-md text-xs leading-5 text-slate-500">
            Con tu código único de seguimiento y un mecanismo adicional de
            verificación podrás consultar el estado de tu incidencia, la
            dependencia responsable y las actualizaciones públicas, sin exponer
            datos personales.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
