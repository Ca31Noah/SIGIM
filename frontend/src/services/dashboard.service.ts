import { apiClient } from './api-client'
import type {
  ApiEnvelope,
  Category,
  DashboardFilters,
  DashboardSummary,
  Department,
} from '../types'

export async function fetchDashboardSummary(
  filters: DashboardFilters,
  signal?: AbortSignal,
): Promise<DashboardSummary> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )
  const response = await apiClient.get<ApiEnvelope<DashboardSummary>>(
    '/dashboard/summary',
    { params, signal },
  )
  return response.data.data
}

export async function fetchCategories(
  signal?: AbortSignal,
): Promise<Category[]> {
  const response = await apiClient.get<ApiEnvelope<Category[]>>('/categories', {
    params: { active: true },
    signal,
  })
  return response.data.data
}

export async function fetchDepartments(
  signal?: AbortSignal,
): Promise<Department[]> {
  const response = await apiClient.get<ApiEnvelope<Department[]>>(
    '/departments',
    { params: { active: true }, signal },
  )
  return response.data.data
}
