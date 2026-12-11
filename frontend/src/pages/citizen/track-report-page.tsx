import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  CalendarClock,
  FileSearch,
  Landmark,
  Loader2,
  MapPinOff,
  SearchCheck,
} from 'lucide-react'
import { trackReport, type TrackedReport } from '../../services/citizen.service'
import { getApiErrorMessage } from '../../services/api-client'
import { formatDateTime } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import type { IncidentStatus } from '../../types'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { FormField } from '../../components/shared/form-field'

const trackSchema = z.object({
  trackingCode: z
    .string()
    .min(4, 'Ingresa tu código de seguimiento')
    .max(30),
  email: z
    .union([z.string().email('Correo inválido'), z.literal('')])
    .optional(),
  phone: z.string().max(30).optional(),
})

type TrackForm = z.infer<typeof trackSchema>

export function TrackReportPage() {
  const [report, setReport] = useState<TrackedReport | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TrackForm>({
    resolver: zodResolver(trackSchema),
    defaultValues: { trackingCode: '', email: '', phone: '' },
  })

  const onSubmit = async (values: TrackForm) => {
    setServerError(null)
    setReport(null)
    try {
      const found = await trackReport(
        values.trackingCode,
        values.email || undefined,
        values.phone || undefined,
      )
      setReport(found)
    } catch (error) {
      setServerError(getApiErrorMessage(error))
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-800">Consultar un reporte</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ingresa el código que recibiste al registrar tu incidencia.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm"
        noValidate
      >
        <div className="space-y-3">
          <FormField
            label="Código de seguimiento"
            htmlFor="trackingCode"
            hint="Formato: SIGIM-XXXXXXXX"
            error={errors.trackingCode?.message}
          >
            <Input
              id="trackingCode"
              placeholder="SIGIM-XXXXXXXX"
              className="font-mono uppercase tracking-wider"
              {...register('trackingCode')}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Correo usado en el reporte (opcional)"
              htmlFor="trackEmail"
              error={errors.email?.message}
            >
              <Input id="trackEmail" type="email" {...register('email')} />
            </FormField>
            <FormField
              label="Teléfono usado (opcional)"
              htmlFor="trackPhone"
              error={errors.phone?.message}
            >
              <Input id="trackPhone" {...register('phone')} />
            </FormField>
          </div>
          <p className="text-[11px] leading-4 text-slate-400">
            Si al reportar dejaste correo o teléfono, se solicita para verificar la
            consulta. Los reportes anónimos se consultan solo con el código.
          </p>
          {serverError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {serverError}
            </div>
          )}
          <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : <SearchCheck />}
            Consultar estado
          </Button>
        </div>
      </form>

      {report && (
        <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-brand-800">
              {report.trackingCode}
            </span>
            <Badge className={statusMeta[report.status as IncidentStatus]?.badgeClass ?? ''}>
              {statusMeta[report.status as IncidentStatus]?.label ?? report.status}
            </Badge>
            {report.validatedPriority && (
              <Badge className={priorityMeta[report.validatedPriority].badgeClass}>
                {priorityMeta[report.validatedPriority].label}
              </Badge>
            )}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800">{report.title}</h2>
            <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600">
              {report.description}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">Registrado</dt>
              <dd className="font-medium text-slate-700">{formatDateTime(report.createdAt)}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">Categoría</dt>
              <dd className="truncate font-medium text-slate-700">{report.category}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">Dependencia</dt>
              <dd className="truncate font-medium text-slate-700">{report.department ?? 'Por asignar'}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-[10px] uppercase tracking-wide text-slate-400">Actualizado</dt>
              <dd className="font-medium text-slate-700">{formatDateTime(report.lastUpdatedAt)}</dd>
            </div>
          </dl>
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Landmark className="h-3.5 w-3.5 text-brand-600" /> Historial de seguimiento
            </h3>
            {report.timeline.length === 0 ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                <MapPinOff className="h-3 w-3" /> Aún no hay novedades públicas para
                este reporte.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {report.timeline.map((item, index) => (
                  <li key={index} className="flex gap-2 text-xs">
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        item.type === 'ESTADO' ? 'bg-emerald-500' : 'bg-brand-500'
                      }`}
                    />
                    <div>
                      <p className="text-slate-600">
                        {item.type === 'ESTADO'
                          ? `Estado actualizado: ${
                              statusMeta[item.status as IncidentStatus]?.label ??
                              item.status
                            }`
                          : item.message}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                        <CalendarClock className="h-3 w-3" />
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {!report && !serverError && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center">
          <FileSearch className="h-8 w-8 text-slate-300" />
          <p className="text-xs text-slate-400">
            Los datos públicos de tu reporte aparecerán aquí.
          </p>
        </div>
      )}
    </div>
  )
}
