import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { getSession } from '../auth'
import { exitDemoMode, isDemoMode } from '../services/api'

const links = [
  { to: '/competicoes', label: 'Competições' },
  { to: '/equipes', label: 'Minhas equipes' },
  { to: '/inscricoes', label: 'Inscrições' },
  { to: '/conducao', label: 'Partidas' },
]

export default function Layout() {
  const navigate = useNavigate()
  const session = getSession()
  const demoMode = isDemoMode()

  function logout() {
    exitDemoMode()
    navigate('/entrar')
  }

  return (
    <div className="min-h-screen bg-[#f3f6f3] text-[#173c2c]">
      <header className="sticky top-0 z-20 border-b border-[#e1e9e1] bg-white">
        <div className="mx-auto flex min-h-14 max-w-[1200px] items-center gap-8 px-5">
          <button onClick={() => navigate('/competicoes')} className="shrink-0 text-xl font-bold tracking-tight text-[#153f2e]">
            / SOCE
          </button>
          <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `whitespace-nowrap px-3 py-5 text-xs font-medium transition ${
                    isActive ? 'text-[#176b4a]' : 'text-[#61746a] hover:text-[#173c2c]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {session?.perfil === 'ADMIN' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `whitespace-nowrap px-3 py-5 text-xs font-medium transition ${
                    isActive ? 'text-[#176b4a]' : 'text-[#61746a] hover:text-[#173c2c]'
                  }`
                }
              >
                Administração
              </NavLink>
            )}
          </nav>
          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            {demoMode && <span className="rounded-full bg-[#edf5eb] px-2 py-1 text-[9px] font-semibold text-[#276342]">DEMO</span>}
            <span className="max-w-40 truncate text-xs text-[#52655b]">{session?.email}</span>
            <button onClick={logout} className="text-xs text-[#52655b] hover:text-[#173c2c]">{demoMode ? 'Sair da demo' : 'Sair'}</button>
          </div>
          <button onClick={logout} className="shrink-0 text-xs text-[#52655b] sm:hidden">{demoMode ? 'Sair da demo' : 'Sair'}</button>
        </div>
      </header>
      <main className="mx-auto min-h-[calc(100vh-118px)] max-w-[1200px] px-5 py-8 md:px-8">
        <Outlet />
      </main>
      <footer className="mx-auto flex max-w-[1200px] justify-between px-5 py-5 text-[10px] text-[#74847a] md:px-8">
        <span>SOCE · O esporte mais organizado.</span>
        <span>© 2026 SOCE</span>
      </footer>
    </div>
  )
}
