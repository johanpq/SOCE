export type UserProfile = 'USER' | 'ADMIN'

export interface Session {
  accessToken: string
  usuarioId: number
  perfil: UserProfile
  email: string
  expiresAt: number
}

const SESSION_KEY = 'soce.session'

function tokenClaims(token: string): Record<string, unknown> {
  const encoded = token.split('.')[1]
  if (!encoded) throw new Error('Sessão inválida. Entre novamente.')
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  return JSON.parse(atob(padded)) as Record<string, unknown>
}

export function saveSession(accessToken: string, expiresIn: number): Session {
  const claims = tokenClaims(accessToken)
  const usuarioId = Number(claims.usuarioId)
  const perfil = claims.perfil
  if (!Number.isInteger(usuarioId) || (perfil !== 'USER' && perfil !== 'ADMIN')) {
    throw new Error('A resposta de autenticação não contém um perfil válido.')
  }

  const expiresAt = Math.min(
    Date.now() + expiresIn * 1000,
    typeof claims.exp === 'number' ? claims.exp * 1000 : Number.POSITIVE_INFINITY,
  )
  const session: Session = {
    accessToken,
    usuarioId,
    perfil,
    email: typeof claims.sub === 'string' ? claims.sub : '',
    expiresAt,
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function readSession(): Session | null {
  if (typeof window === 'undefined') return null
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null

  try {
    const session = JSON.parse(raw) as Session
    if (!session.accessToken || session.expiresAt <= Date.now()) {
      clearSession()
      return null
    }
    return session
  } catch {
    clearSession()
    return null
  }
}

export function clearSession(): void {
  if (typeof window !== 'undefined') sessionStorage.removeItem(SESSION_KEY)
}