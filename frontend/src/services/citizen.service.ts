import { apiClient } from './api-client'
import type { ApiEnvelope, Priority } from '../types'

export interface CitizenReportResult {
  trackingCode: string
  incidentCode: string
  createdAt: string
  status: string
  preliminaryPriority?: Priority
  emergencyWarning?: string | null
}

export interface TrackedReport {
  trackingCode: string
  createdAt: string
  title: string
  description: string
  category: string
  status: string
  validatedPriority: Priority | null
  department: string | null
  updates: Array<{ message: string; createdAt: string }>
  timeline: Array<{
    type: 'ESTADO' | 'ACTUALIZACION'
    status: string | null
    message: string | null
    createdAt: string
  }>
  lastUpdatedAt: string
}

export async function submitCitizenReport(
  formData: FormData,
): Promise<CitizenReportResult> {
  const response = await apiClient.post<ApiEnvelope<CitizenReportResult>>(
    '/citizen-reports',
    formData,
  )
  return response.data.data
}

export async function trackReport(
  trackingCode: string,
  email?: string,
  phone?: string,
): Promise<TrackedReport> {
  const response = await apiClient.get<ApiEnvelope<TrackedReport>>(
    `/citizen-reports/track/${encodeURIComponent(trackingCode.trim().toUpperCase())}`,
    { params: { email: email || undefined, phone: phone || undefined } },
  )
  return response.data.data
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<string | null> {
  const response = await apiClient.get<ApiEnvelope<{ address: string | null }>>(
    '/geocoding/reverse',
    { params: { lat: latitude, lng: longitude } },
  )
  return response.data.data.address
}
