export type Priority = 'P1' | 'P2' | 'P3' | 'P4'

export type IncidentStatus =
  | 'PENDIENTE'
  | 'EN_PROCESO'
  | 'ATENDIDA'
  | 'RECHAZADA'

export interface CategoryRef {
  id: string
  name: string
  color: string
}

export interface Incident {
  id: string
  code: string
  title: string
  category: CategoryRef
  location: string
  priority: Priority
  status: IncidentStatus
  createdAt: string
}

export interface MonthlyPoint {
  month: string
  label: string
  count: number
  previousCount: number
}

export interface CategorySlice {
  id: string
  name: string
  color: string
  count: number
}

export interface DashboardSummary {
  total: number
  pending: number
  inProgress: number
  attended: number
  byPriority: Record<Priority, number>
  monthly: MonthlyPoint[]
  byCategory: CategorySlice[]
  recentIncidents: Incident[]
}

export interface DashboardFilters {
  from?: string
  to?: string
  categoryId?: string
  status?: IncidentStatus
  departmentId?: string
}

export interface Category {
  id: string
  name: string
  color: string
  active: boolean
}

export interface Department {
  id: string
  name: string
  active: boolean
}

export interface ApiEnvelope<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorEnvelope {
  statusCode: number
  message: string | string[]
  error?: string
}
