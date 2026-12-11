import { useCallback, useEffect, useState } from 'react'
import { Loader2, Save, Settings as SettingsIcon, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useApiQuery } from '../../hooks/use-api-query'
import {
  fetchPermissions,
  fetchSettings,
  updateRolePermissions,
  updateSetting,
  type PermissionInfo,
  type SystemSetting,
} from '../../services/settings.service'
import { fetchRoles } from '../../services/users.service'
import type { Role } from '../../types'
import { Button } from '../../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { Input } from '../../components/ui/input'

interface FieldDef {
  key: string
  label: string
  kind: 'number' | 'text' | 'boolean'
  scale?: number
  suffix?: string
}

const SETTING_TITLES: Record<string, string> = {
  priority_weights: 'Ponderaciones del motor de prioridades',
  priority_thresholds: 'Umbrales de clasificación P1–P4',
  priority_urban_center: 'Centro urbano de referencia',
  anonymous_reports_allowed: 'Reportes anónimos',
  institution: 'Identidad institucional',
  priority_category_profiles: 'Perfiles por categoría',
  priority_special_rules: 'Reglas especiales de escalamiento',
}

const SETTING_FIELDS: Record<string, FieldDef[]> = {
  priority_weights: [
    { key: 'riskToPeople', label: 'Riesgo para las personas', kind: 'number', scale: 100, suffix: '%' },
    { key: 'communityImpact', label: 'Impacto comunitario', kind: 'number', scale: 100, suffix: '%' },
    { key: 'severity', label: 'Gravedad', kind: 'number', scale: 100, suffix: '%' },
    { key: 'locationExposure', label: 'Ubicación y exposición', kind: 'number', scale: 100, suffix: '%' },
    { key: 'reportedUrgency', label: 'Urgencia reportada', kind: 'number', scale: 100, suffix: '%' },
  ],
  priority_thresholds: [
    { key: 'P1', label: 'Umbral P1 (crítica)', kind: 'number', suffix: 'pts' },
    { key: 'P2', label: 'Umbral P2 (alta)', kind: 'number', suffix: 'pts' },
    { key: 'P3', label: 'Umbral P3 (media)', kind: 'number', suffix: 'pts' },
  ],
  priority_urban_center: [
    { key: 'latitude', label: 'Latitud', kind: 'number' },
    { key: 'longitude', label: 'Longitud', kind: 'number' },
    { key: 'radiusKm', label: 'Radio (km)', kind: 'number' },
  ],
  anonymous_reports_allowed: [
    { key: 'allowed', label: 'Permitir reportes ciudadanos anónimos', kind: 'boolean' },
  ],
  institution: [
    { key: 'name', label: 'Nombre institucional', kind: 'text' },
    { key: 'shortName', label: 'Siglas', kind: 'text' },
    { key: 'city', label: 'Ciudad', kind: 'text' },
    { key: 'province', label: 'Provincia', kind: 'text' },
    { key: 'currency', label: 'Moneda', kind: 'text' },
  ],
}

function ObjectSettingEditor({
  setting,
  fields,
  onSaved,
}: {
  setting: SystemSetting
  fields: FieldDef[]
  onSaved: () => void
}) {
  const buildDraft = useCallback(() => {
    const record = (setting.value ?? {}) as Record<string, unknown>
    return Object.fromEntries(
      fields.map((field) => [
        field.key,
        field.kind === 'boolean'
          ? Boolean(record[field.key])
          : field.kind === 'number'
            ? String(Number(record[field.key] ?? 0) * (field.scale ?? 1))
            : String(record[field.key] ?? ''),
      ]),
    ) as Record<string, string | boolean>
  }, [setting, fields])

  const [draft, setDraft] = useState<Record<string, string | boolean>>(buildDraft)
  const [saving, setSaving] = useState(false)

  useEffect(() => setDraft(buildDraft()), [buildDraft])

  async function save() {
    const record = (setting.value ?? {}) as Record<string, unknown>
    const value: Record<string, unknown> = { ...record }
    for (const field of fields) {
      if (field.kind === 'boolean') {
        value[field.key] = Boolean(draft[field.key])
      } else if (field.kind === 'number') {
        const raw = Number(draft[field.key])
        if (Number.isNaN(raw)) {
          toast.error(`Valor inválido en "${field.label}"`)
          return
        }
        value[field.key] = raw / (field.scale ?? 1)
      } else {
        value[field.key] = String(draft[field.key] ?? '').trim()
      }
    }
    if (setting.key === 'priority_weights') {
      const sum = fields.reduce((acc, field) => acc + Number(value[field.key] ?? 0), 0)
      if (Math.abs(sum - 1) > 0.001) {
        toast.error('Las ponderaciones deben sumar 100%')
        return
      }
    }
    setSaving(true)
    try {
      await updateSetting(setting.key, value)
      toast.success('Configuración actualizada')
      onSaved()
    } catch {
      toast.error('No se pudo guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {fields.map((field) =>
          field.kind === 'boolean' ? (
            <label
              key={field.key}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 sm:col-span-2"
            >
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-brand-700"
                checked={Boolean(draft[field.key])}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    [field.key]: event.target.checked,
                  }))
                }
              />
              {field.label}
            </label>
          ) : (
            <label key={field.key} className="block text-[11px] text-slate-500">
              {field.label}
              <div className="mt-1 flex items-center gap-1.5">
                <Input
                  type={field.kind === 'number' ? 'number' : 'text'}
                  step={field.kind === 'number' ? 'any' : undefined}
                  value={String(draft[field.key] ?? '')}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                />
                {field.suffix && (
                  <span className="text-[10px] text-slate-400">{field.suffix}</span>
                )}
              </div>
            </label>
          ),
        )}
      </div>
      <Button size="sm" disabled={saving} onClick={() => void save()}>
        {saving ? <Loader2 className="animate-spin" /> : <Save />} Guardar
      </Button>
    </div>
  )
}

function SettingCard({
  setting,
  onSaved,
}: {
  setting: SystemSetting
  onSaved: () => void
}) {
  const fields = SETTING_FIELDS[setting.key]
  return (
    <Card className={fields ? '' : 'md:col-span-2'}>
      <CardHeader>
        <CardTitle className="text-sm">
          {SETTING_TITLES[setting.key] ?? setting.key}
        </CardTitle>
        <CardDescription>
          {setting.description ?? 'Parámetro del sistema'} ·{' '}
          <code className="text-[10px] text-slate-400">{setting.key}</code>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {fields ? (
          <ObjectSettingEditor
            setting={setting}
            fields={fields}
            onSaved={onSaved}
          />
        ) : (
          <pre className="max-h-40 overflow-auto rounded-lg bg-slate-50 p-3 text-[10px] leading-4 text-slate-500">
            {JSON.stringify(setting.value, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  )
}

function PermissionsMatrix({
  roles,
  permissions,
  onSaved,
}: {
  roles: Role[]
  permissions: PermissionInfo[]
  onSaved: () => void
}) {
  const buildDrafts = useCallback(
    () =>
      Object.fromEntries(
        roles.map((role) => [role.id, [...role.permissions]]),
      ) as Record<string, string[]>,
    [roles],
  )
  const [drafts, setDrafts] = useState<Record<string, string[]>>(buildDrafts)
  const [saving, setSaving] = useState(false)

  useEffect(() => setDrafts(buildDrafts()), [buildDrafts])

  function toggle(roleId: string, code: string) {
    setDrafts((current) => {
      const selected = current[roleId] ?? []
      return {
        ...current,
        [roleId]: selected.includes(code)
          ? selected.filter((item) => item !== code)
          : [...selected, code],
      }
    })
  }

  async function save() {
    const changed = roles.filter((role) => {
      if (role.name === 'ADMIN') return false
      const draft = drafts[role.id] ?? []
      return (
        draft.length !== role.permissions.length ||
        draft.some((code) => !role.permissions.includes(code))
      )
    })
    if (changed.length === 0) {
      toast.info('Sin cambios de permisos')
      return
    }
    setSaving(true)
    try {
      for (const role of changed) {
        await updateRolePermissions(role.id, drafts[role.id] ?? [])
      }
      toast.success(
        `Permisos actualizados: ${changed.map((role) => role.name).join(', ')}`,
      )
      onSaved()
    } catch {
      toast.error('No se pudieron guardar los permisos')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
              <th className="py-2 pr-3 font-medium">Permiso</th>
              {roles.map((role) => (
                <th key={role.id} className="px-2 py-2 text-center font-medium">
                  {role.name}
                  <span className="block text-[9px] font-normal normal-case text-slate-400">
                    {role.usersCount} usuario(s)
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((permission) => (
              <tr
                key={permission.code}
                className="border-b border-slate-100 last:border-0"
              >
                <td className="py-1.5 pr-3">
                  <p className="font-mono text-[10px] font-medium text-slate-700">
                    {permission.code}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {permission.description}
                  </p>
                </td>
                {roles.map((role) => {
                  const checked =
                    role.name === 'ADMIN' ||
                    (drafts[role.id] ?? []).includes(permission.code)
                  return (
                    <td key={role.id} className="px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-brand-700 disabled:opacity-40"
                        checked={checked}
                        disabled={role.name === 'ADMIN'}
                        onChange={() => toggle(role.id, permission.code)}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={saving} onClick={() => void save()}>
          {saving ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
          Guardar permisos
        </Button>
        <p className="text-[10px] text-slate-400">
          El rol Administrador conserva acceso completo y no puede modificarse.
        </p>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const settingsFetcher = useCallback(
    (signal: AbortSignal) => fetchSettings(signal),
    [],
  )
  const rolesFetcher = useCallback(
    (signal: AbortSignal) => fetchRoles(signal),
    [],
  )
  const permissionsFetcher = useCallback(
    (signal: AbortSignal) => fetchPermissions(signal),
    [],
  )

  const {
    data: settings,
    loading,
    error,
    refetch,
  } = useApiQuery(settingsFetcher, [])
  const { data: roles, refetch: refetchRoles } = useApiQuery(rolesFetcher, [])
  const { data: permissions } = useApiQuery(permissionsFetcher, [])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
          <SettingsIcon className="h-5 w-5 text-brand-700" /> Configuración
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Parámetros institucionales, motor de prioridades y permisos por rol.
          Los cambios quedan registrados en la base institucional.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Parámetros del sistema
        </h2>
        {loading || !settings ? (
          <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-14">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {settings.map((setting) => (
              <SettingCard
                key={setting.id}
                setting={setting}
                onSaved={() => void refetch()}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Permisos por rol
        </h2>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Matriz de permisos</CardTitle>
            <CardDescription>
              Los permisos se aplican tanto en la interfaz como en el backend.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {roles && permissions ? (
              <PermissionsMatrix
                roles={roles}
                permissions={permissions}
                onSaved={() => void refetchRoles()}
              />
            ) : (
              <p className="py-6 text-center text-xs text-slate-400">
                Cargando roles y permisos…
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
