import { Navigate, Outlet } from 'react-router-dom'
import { getSession } from '../auth'

export default function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const session = getSession()
  if (!session) return <Navigate to="/entrar" replace />
  if (adminOnly && session.perfil !== 'ADMIN') return <Navigate to="/competicoes" replace />
  return <Outlet />
}
