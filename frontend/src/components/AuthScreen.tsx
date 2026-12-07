'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import Feedback from '@/components/Feedback'
import { api, apiErrorMessage } from '@/lib/api'
import { saveSession } from '@/lib/session'

export default function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter()
  const [form, setForm] = useState({ nome: '', email: '', cpf: '', senha: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = mode === 'login'
        ? await api.auth.login({ email: form.email, senha: form.senha })
        : await api.auth.register(form)
      saveSession(response.accessToken, response.expiresIn)
      router.replace('/competicoes')
    } catch (caught) {
      setError(caught instanceof Error && caught.message.includes('perfil válido')
        ? 'Não foi possível validar a sessão recebida.'
        : apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  const registering = mode === 'register'
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(350px,0.9fr)_1.1fr]">
      <section className="flex min-h-[250px] flex-col justify-between bg-[var(--forest)] px-6 py-7 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
        <Link href="/login" className="w-fit text-xl font-black tracking-tight">/ SOCE</Link>
        <div className="max-w-lg py-7 lg:py-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--lime)]">Do primeiro apito à final</p>
          <h1 className="mt-5 text-4xl font-black leading-[1.05] sm:text-5xl">Menos planilhas.<br />Mais jogo.</h1>
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/75">Organize competições, reúna sua equipe e acompanhe cada resultado em um só lugar.</p>
          <div className="mt-8 flex flex-wrap gap-5 text-[10px] font-bold uppercase tracking-wide text-[var(--lime)]">
            <span>01 Organize</span><span>02 Compita</span><span>03 Acompanhe</span>
          </div>
        </div>
        <p className="hidden text-xs text-white/60 lg:block">SOCE · O esporte mais organizado.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="w-full max-w-md">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">{registering ? 'Faça parte do SOCE' : 'Bem-vindo ao SOCE'}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--forest)]">{registering ? 'Crie sua conta.' : 'Entre para o jogo.'}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{registering ? 'Cadastre-se para organizar ou participar.' : 'Acesse sua conta e acompanhe suas competições.'}</p>
          {error && <div className="mt-5"><Feedback message={error} /></div>}
          <form onSubmit={submit} className="mt-7 space-y-4">
            {registering && <>
              <label className="block text-xs font-semibold text-[#29483a]">Nome completo
                <input autoComplete="name" required maxLength={255} value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-[#29483a]">CPF
                <input autoComplete="off" inputMode="numeric" pattern="[0-9]{11}" maxLength={11} required aria-describedby="cpf-help" value={form.cpf} onChange={(event) => setForm({ ...form, cpf: event.target.value.replace(/\D/g, '').slice(0, 11) })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm font-normal" />
                <span id="cpf-help" className="mt-1 block text-[10px] font-normal text-[#738178]">Informe os 11 dígitos, sem pontuação.</span>
              </label>
            </>}
            <label className="block text-xs font-semibold text-[#29483a]">E-mail
              <input autoComplete="email" type="email" maxLength={254} required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm font-normal" />
            </label>
            <label className="block text-xs font-semibold text-[#29483a]">Senha
              <input autoComplete={registering ? 'new-password' : 'current-password'} type="password" minLength={registering ? 8 : undefined} maxLength={72} required value={form.senha} onChange={(event) => setForm({ ...form, senha: event.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm font-normal" />
            </label>
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-md bg-[#216b4b] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#18583c] disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Aguarde...' : registering ? 'Criar conta' : 'Entrar'} {!loading && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>
          <p className="mt-6 text-xs text-[#738178]">
            {registering ? 'Já possui uma conta? ' : 'Ainda não tem uma conta? '}
            <Link href={registering ? '/login' : '/register'} className="font-bold text-[var(--leaf)] hover:underline">{registering ? 'Entrar' : 'Criar conta'}</Link>
          </p>
        </div>
      </section>
    </main>
  )
}