import { Megaphone, MapPin, Camera, ShieldCheck } from 'lucide-react'
import { Badge } from '../../components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'

const steps = [
  { icon: Megaphone, title: 'Describe el problema', text: 'Categoría, título, detalle y urgencia percibida.' },
  { icon: MapPin, title: 'Ubica la incidencia', text: 'Con tu GPS o seleccionando el lugar en el mapa.' },
  { icon: Camera, title: 'Adjunta evidencias', text: 'Fotografías desde la cámara o galería del dispositivo.' },
  { icon: ShieldCheck, title: 'Recibe tu código', text: 'Código único de seguimiento para consultar el estado.' },
]

export function ReportIncidentPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="text-center">
        <Badge variant="muted">Fase 3</Badge>
        <h1 className="mt-2 text-2xl font-bold text-slate-800">
          Reportar una incidencia
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          El formulario ciudadano público estará disponible en la Fase 3. Estos
          son sus pasos:
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>¿Cómo funcionará el reporte?</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {steps.map((step) => (
            <div key={step.title} className="flex gap-3 rounded-lg border border-slate-100 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <step.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700">{step.title}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{step.text}</p>
              </div>
            </div>
          ))}
          <p className="text-[11px] leading-5 text-slate-400 sm:col-span-2">
            No se requerirá una cuenta. Los datos de contacto serán opcionales y
            se respetará la política municipal de reportes anónimos.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
