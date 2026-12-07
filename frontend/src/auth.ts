import { clearToken, getToken } from './services/api'

export interface SessionInfo {
  usuarioId: number
  perfil: 'USER' | 'ADMIN'
  email: string
}

export function getSession(): SessionInfo | null {
  const token = getToken()
  if (!token) return null

  try {
    const payload = token.split('.')[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    const decoded = JSON.parse(atob(payload))
    return {
      usuarioId: Number(decoded.usuarioId),
      perfil: decoded.perfil,
      email: decoded.sub || '',
    }
  } catch {
    clearToken()
    return null
  }
}
