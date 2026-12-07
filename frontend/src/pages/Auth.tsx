import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Feedback from '../components/Feedback'
import { api, enableDemoMode, formatApiError, setToken } from '../services/api'

export default function Auth() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ nome: '', email: '', cpf: '', senha: '' })

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const token = mode === 'login'
        ? await api.auth.login({ email: form.email, senha: form.senha })
        : await api.auth.register(form)
      setToken(token.accessToken)
      navigate('/competicoes')
    } catch (caught) {
      setError(formatApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f6f3] text-[#173c2c]">
      <header className="flex h-14 items-center justify-between border-b border-[#e1e9e1] bg-white px-6 md:px-10">
        <span className="text-xl font-bold tracking-tight text-[#153f2e]">/ SOCE</span>
        <span className="hidden text-[10px] uppercase tracking-wide text-[#64766c] sm:block">Seu próximo campeonato começa aqui</span>
      </header>
      <main className="mx-auto grid w-full max-w-[1200px] flex-1 items-center gap-10 px-6 py-10 md:grid-cols-2 md:px-10">
        <section className="flex min-h-[440px] flex-col justify-between rounded-xl bg-[#153f2e] p-8 text-white md:p-10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#d3ef75]">Do primeiro apito à final</p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-5xl">
              Menos planilhas.<br />Mais jogo.
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-6 text-white/75">
              Organize competições, reúna sua equipe e acompanhe cada resultado em um só lugar.
            </p>
            <div className="mt-6 flex gap-4 text-[9px] font-bold uppercase tracking-wide text-[#d3ef75]">
              <span>01 Organize</span><span>02 Compita</span><span>03 Acompanhe</span>
            </div>
          </div>
          <p className="max-w-xs text-lg font-semibold leading-6">O próximo grande jogo começa com você.</p>
        </section>

        <section className="mx-auto w-full max-w-md py-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#176b4a]">
            {mode === 'login' ? 'Bem-vindo ao SOCE' : 'Faça parte do SOCE'}
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#153f2e]">
            {mode === 'login' ? 'Entre para o jogo.' : 'Crie sua conta.'}
          </h2>
          <p className="mt-2 text-sm text-[#738178]">
            {mode === 'login' ? 'Acesse sua conta e acompanhe suas competições.' : 'Cadastre-se para organizar ou participar.'}
          </p>
          {error && <div className="mt-5"><Feedback type="error" message={error} /></div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <label className="block text-xs font-semibold text-[#29483a]">Nome
                  <input className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#267553] focus:ring-2 focus:ring-[#267553]/10" value={form.nome} onChange={(e) => update('nome', e.target.value)} required />
                </label>
                <label className="block text-xs font-semibold text-[#29483a]">CPF
                  <input inputMode="numeric" maxLength={11} placeholder="Somente números" className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#267553] focus:ring-2 focus:ring-[#267553]/10" value={form.cpf} onChange={(e) => update('cpf', e.target.value)} required />
                </label>
              </>
            )}
            <label className="block text-xs font-semibold text-[#29483a]">E-mail
              <input type="email" placeholder="voce@exemplo.com" className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#267553] focus:ring-2 focus:ring-[#267553]/10" value={form.email} onChange={(e) => update('email', e.target.value)} required />
            </label>
            <label className="block text-xs font-semibold text-[#29483a]">Senha
              <input type="password" className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#267553] focus:ring-2 focus:ring-[#267553]/10" value={form.senha} onChange={(e) => update('senha', e.target.value)} required />
            </label>
            <button disabled={loading} className="w-full rounded-md bg-[#216b4b] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#18583c] disabled:opacity-60">
              {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>
          <div className="mt-5 text-xs text-[#738178]">
            {mode === 'login' ? 'Ainda não tem uma conta? ' : 'Já possui uma conta? '}
            <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }} className="font-semibold text-[#176b4a] hover:underline">
              {mode === 'login' ? 'Criar conta →' : 'Entrar →'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => { enableDemoMode(); navigate('/competicoes') }}
            className="mt-5 rounded-md border border-[#d9e3da] px-3 py-2 text-[10px] font-medium text-[#61746a] transition hover:border-[#9db9a4] hover:bg-white"
          >
            Modo demonstração (sem backend)
          </button>
        </section>
      </main>
      <footer className="flex justify-between px-6 py-5 text-[10px] text-[#74847a] md:px-10">
        <span>SOCE · O esporte mais organizado.</span><span>© 2026 SOCE</span>
      </footer>
    </div>
  )
}
