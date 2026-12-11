import axios from 'axios'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'La solicitud tardó demasiado. Verifique su conexión e intente nuevamente.'
    }
    if (!error.response) {
      return 'No se pudo conectar con el servidor. Verifique que la API esté en ejecución.'
    }
    const message = (error.response.data as { message?: string | string[] })
      ?.message
    if (Array.isArray(message)) return message.join('. ')
    if (typeof message === 'string') return message
    return `Error ${error.response.status} del servidor.`
  }
  return 'Ocurrió un error inesperado.'
}
