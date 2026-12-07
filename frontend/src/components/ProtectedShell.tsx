'use client'

import { ArrowUpRight, LogOut, Shield, Trophy, Users } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { clearSession, readSession, type Session } from '@/lib/session'

const links = [
  { href: '/competicoes', label: 'Competições', icon: Trophy },
  { href: '/equipes', label: 'Minhas equipes', icon: Users },
  { href: '/inscricoes', label: 'Inscrições', icon: ArrowUpRight },
]

export default function ProtectedShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const currentPath = pathname ?? '/'
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const current = readSession()
    setSession(current)
    setReady(true)
    if (!current) router.replace('/login')
    else if (currentPath.startsWith('/admin') && current.perfil !== 'ADMIN') router.replace('/competicoes')
  }, [currentPath, router])

  function logout() {
    clearSession()
    router.replace('/login')
  }

  if (!ready || !session || (currentPath.startsWith('/admin') && session.perfil !== 'ADMIN')) {
    return <main className="grid min-h-screen place-items-center text-sm text-[#6f7e75]">Carregando sua sessão...</main>
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white">
        <div className="mx-auto flex min-h-14 max-w-7xl items-center gap-6 px-4 sm:px-7">
          <Link href="/competicoes" className="shrink-0 text-xl font-black tracking-tight text-[var(--forest)]">/ SOCE</Link>
          <nav aria-label="Navegação principal" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={currentPath === href ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-xs font-semibold transition ${currentPath === href || currentPath.startsWith(`${href}/`) ? 'border-[var(--leaf)] text-[var(--forest)]' : 'border-transparent text-[#708077] hover:text-[var(--forest)]'}`}>
                <Icon size={15} aria-hidden="true" />{label}
              </Link>
            ))}
            {session.perfil === 'ADMIN' && (
              <Link href="/admin/usuarios" aria-current={currentPath.startsWith('/admin') ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-xs font-semibold ${currentPath.startsWith('/admin') ? 'border-[var(--leaf)] text-[var(--forest)]' : 'border-transparent text-[#708077] hover:text-[var(--forest)]'}`}>
                <Shield size={15} aria-hidden="true" />Administração
              </Link>
            )}
          </nav>
          <div className="hidden max-w-52 items-center gap-3 sm:flex">
            <span className="truncate text-xs text-[#52655b]">{session.email}</span>
            <button type="button" onClick={logout} title="Sair" aria-label="Sair da conta" className="rounded p-2 text-[#52655b] hover:bg-[#f3f6f2]">
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
          <button type="button" onClick={logout} aria-label="Sair da conta" className="rounded p-2 text-[#52655b] hover:bg-[#f3f6f2] sm:hidden">
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main className="mx-auto min-h-[calc(100vh-7rem)] max-w-7xl px-4 py-6 sm:px-7 sm:py-9">{children}</main>
      <footer className="mx-auto flex max-w-7xl justify-between px-4 py-5 text-[10px] text-[#74847a] sm:px-7">
        <span>SOCE · O esporte mais organizado.</span><span>© 2026 SOCE</span>
      </footer>
    </div>
  )
}