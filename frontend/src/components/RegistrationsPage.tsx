'use client'

import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Feedback from '@/components/Feedback'
import RegistrationModal from '@/components/RegistrationModal'
import { api, apiErrorMessage, dentroDoPrazoDeInscricao, formatDataCompeticao, formatTaxaInscricao, type Competicao, type Inscricao } from '@/lib/api'

export default function RegistrationsPage() {
  const [competitions, setCompetitions] = useState<Competicao[]>([])
  const [registrations, setRegistrations] = useState<Inscricao[]>([])
  const [selected, setSelected] = useState<Competicao | null>(null)
  const [existing, setExisting] = useState<Inscricao | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [all, mine] = await Promise.all([api.competicoes.listar(), api.inscricoes.minhas()])
      setCompetitions(all)
      setRegistrations(mine)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  function pay(registration: Inscricao) {
    const competition = competitions.find((item) => item.id === registration.competicaoId)
    if (!competition) {
      setError('Não foi possível carregar os dados desta competição.')
      return
    }
    setExisting(registration)
    setSelected(competition)
  }

  const registeredCompetitionIds = new Set(
    registrations
      .filter((registration) => registration.status !== 'CANCELADA')
      .map((registration) => registration.competicaoId),
  )
  const openCompetitions = competitions.filter(
    (item) => dentroDoPrazoDeInscricao(item) && !registeredCompetitionIds.has(item.id),
  )
  return <>
    <header className="mb-6">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">Participação</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--forest)]">Inscrições</h1>
    </header>
    {error && <div className="mb-4"><Feedback message={error} /></div>}
    {loading ? <p role="status" className="py-10 text-center text-sm text-[var(--muted)]">Carregando inscrições...</p> : <>
      <section>
        <div className="mb-3 flex items-end justify-between"><div><h2 className="text-base font-bold text-[var(--forest)]">Competições abertas</h2><p className="mt-1 text-xs text-[var(--muted)]">Escolha uma competição para iniciar a inscrição.</p></div><span className="text-xs text-[var(--muted)]">{openCompetitions.length}</span></div>
        {openCompetitions.length === 0 ? <p className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-8 text-center text-sm text-[var(--muted)]">Nenhuma competição com inscrições abertas.</p> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {openCompetitions.map((item) => <article key={item.id} className="rounded-lg border border-[var(--line)] bg-white p-4">
            <p className="text-[9px] font-bold uppercase tracking-wide text-[#276342]">{item.modalidade === 'EQUIPE' ? 'Equipe' : 'Individual'} · {item.tipo === 'PONTOS_CORRIDOS' ? 'Pontos corridos' : 'Chaveamento'}</p>
            <h3 className="mt-2 font-bold text-[var(--forest)]">{item.nome}</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">Taxa: {formatTaxaInscricao(item.taxa)}</p>
            {(item.dataInicio || item.dataFim) && <p className="mt-1 text-[10px] text-[var(--muted)]">{item.dataInicio && `Início: ${formatDataCompeticao(item.dataInicio)}`}{item.dataInicio && item.dataFim && ' · '}{item.dataFim && `Término: ${formatDataCompeticao(item.dataFim)}`}</p>}
            <button type="button" onClick={() => { setSelected(item); setExisting(undefined) }} className="mt-4 inline-flex w-full items-center justify-between rounded-md bg-[#216b4b] px-3 py-2.5 text-xs font-bold text-white">Inscrever-se <ArrowRight size={14} aria-hidden="true" /></button>
          </article>)}
        </div>}
      </section>
      <section className="mt-8">
        <div className="mb-3 flex items-end justify-between"><div><h2 className="text-base font-bold text-[var(--forest)]">Minhas inscrições</h2><p className="mt-1 text-xs text-[var(--muted)]">Acompanhe o status e conclua pagamentos pendentes.</p></div><span className="text-xs text-[var(--muted)]">{registrations.length}</span></div>
        <div className="overflow-hidden rounded-lg border border-[var(--line)] bg-white">
          {registrations.length === 0 ? <p className="py-10 text-center text-sm text-[var(--muted)]">Você ainda não possui inscrições.</p> : registrations.map((registration) => <div key={registration.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ed] px-4 py-4 last:border-0 sm:px-5">
            <div><Link href={`/competicoes/${registration.competicaoId}`} className="text-sm font-bold text-[var(--forest)] hover:underline">{registration.competicaoNome}</Link><p className="mt-1 text-[10px] text-[var(--muted)]">Inscrição #{registration.id} · {formatTaxaInscricao(registration.valor)}</p></div>
            <div className="flex items-center gap-3"><span className={`rounded-sm px-2 py-1 text-[10px] font-bold ${registration.status === 'CONFIRMADA' ? 'bg-[#eaf4e5] text-[#276342]' : registration.status === 'CANCELADA' ? 'bg-[#f0f1ef] text-[#65736a]' : 'bg-[#fff4d8] text-[#845b11]'}`}>{registration.status === 'PENDENTE_PAGAMENTO' ? 'Pendente' : registration.status === 'CONFIRMADA' ? 'Confirmada' : 'Cancelada'}</span>
              {registration.status === 'PENDENTE_PAGAMENTO' && <button type="button" onClick={() => pay(registration)} className="text-xs font-bold text-[var(--leaf)] hover:underline">Pagar</button>}
            </div>
          </div>)}
        </div>
      </section>
    </>}
    {selected && <RegistrationModal competition={selected} existing={existing} onClose={() => { setSelected(null); setExisting(undefined) }} onComplete={() => void load()} />}
  </>
}