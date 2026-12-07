import type { ApiErrorPayload } from './api'

export class ApiError extends Error {
  status: number
  payload: ApiErrorPayload

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.erro || payload.message || 'Erro na comunicação com o servidor')
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export function formatApiError(error: unknown): string {
  if (error instanceof ApiError) {
    const payload = error.payload && typeof error.payload === 'object'
      ? error.payload
      : { message: String(error.payload) }
    const body = Object.entries(payload)
      .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
      .join(' · ')
    return `HTTP ${error.status}${body ? ` — ${body}` : ' — A API recusou a solicitação sem detalhes no corpo.'}`
  }
  if (error instanceof TypeError) {
    return `Erro de rede: ${error.message}`
  }
  if (error instanceof Error) {
    return error.message
  }
  return `Erro inesperado: ${typeof error === 'string' ? error : JSON.stringify(error)}`
}
