import type { ReactNode } from 'react'
import ProtectedShell from '@/components/ProtectedShell'

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <ProtectedShell>{children}</ProtectedShell>
}