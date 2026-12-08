'use client'

import { Check, CircleDollarSign } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import Feedback from '@/components/Feedback'
import Modal from '@/components/Modal'
import { api, apiErrorMessage, formatTaxaInscricao, type Competicao, type Equipe, type Inscricao, type MetodoPagamento } from '@/lib/api'

export default function RegistrationModal({
  competition,
  existing,
  onClose,
  onComplete,
}: {
  competition: Competicao
  existing?: Inscricao
  onClose: () => void
  onComplete: () => void
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [teams, setTeams] = useState<Equipe[]>([])
  const [teamId, setTeamId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<MetodoPagamento>('PIX')
  const [pending, setPending] = useState<Inscricao | null>(existing ?? null)
  const [done, setDone] = useState<'paid' | 'registered' | 'cancelled' | null>(null)
  const [loadingTeams, setLoadingTeams] = useState(competition.modalidade === 'EQUIPE' && !existing)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (competition.modalidade !== 'EQUIPE' || existing) return
    void api.equipes.listar().then((items) => {
      const eligible = competition.quantidadeMembros
        ? items.filter((team) => team.atletas.length === competition.quantidadeMembros)
        : items
      setTeams(eligible)
      setTeamId(eligible[0] ? String(eligible[0].id) : '')
    }).catch((caught: unknown) => setError(apiErrorMessage(caught))).finally(() => setLoadingTeams(false))
  }, [competition.id, competition.modalidade, competition.quantidadeMembros, existing])

  async function createRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const response = await api.inscricoes.criar({
        competicaoId: competition.id,
        equipeId: competition.modalidade === 'EQUIPE' ? Number(teamId) : undefined,
      })
      setPending(response)
      if (response.status === 'CONFIRMADA') {
        setDone('registered')
        onComplete()
        if (pathname !== '/inscricoes') router.push('/inscricoes')
      }
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmPayment() {
    if (!pending) return
    setSubmitting(true)
    setError('')
    try {
      await api.inscricoes.pagar(pending.id, paymentMethod)
      setDone('paid')
      onComplete()
      if (pathname !== '/inscricoes') router.push('/inscricoes')
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  async function cancelRegistration() {
    if (!pending) return
    setSubmitting(true)
    setError('')
    try {
      await api.inscricoes.cancelar(pending.id)
      setDone('cancelled')
      onComplete()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  const eligibleTeams = teams
  return (
    <Modal title={done === 'paid' ? 'Pagamento confirmado' : done === 'registered' ? 'Inscrição confirmada' : done === 'cancelled' ? 'Inscrição cancelada' : pending ? 'Confirmar pagamento' : 'Inscrever-se'} onClose={onClose}>
      {done ? <div className="text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#eaf4e5] text-[#276342]"><Check size={22} aria-hidden="true" /></span>
        <p className="mt-4 text-sm font-bold text-[var(--forest)]">{done === 'paid' ? 'Pagamento aprovado. Sua inscrição está confirmada.' : done === 'registered' ? 'Sua inscrição gratuita está confirmada.' : 'A inscrição foi cancelada e não está ativa.'}</p>
        <button type="button" onClick={onClose} className="mt-6 w-full rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white">Fechar</button>
      </div> : pending ? <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--leaf)]">Etapa 2 de 2</p>
        <h3 className="mt-2 text-lg font-bold text-[var(--forest)]">Resumo da inscrição</h3>
        <dl className="mt-4 divide-y divide-[#e7eee7] rounded-md bg-[#f7faf6] px-4">
          <div className="flex justify-between gap-3 py-3 text-xs"><dt className="text-[var(--muted)]">Competição</dt><dd className="text-right font-semibold">{competition.nome}</dd></div>
          <div className="flex justify-between gap-3 py-3 text-xs"><dt className="text-[var(--muted)]">Participante</dt><dd className="text-right font-semibold">{pending.participanteNome ?? 'Inscrição individual'}</dd></div>
          <div className="flex justify-between gap-3 py-3 text-xs"><dt className="text-[var(--muted)]">Taxa</dt><dd className="text-right text-base font-black text-[var(--forest)]">{formatTaxaInscricao(pending.valor)}</dd></div>
        </dl>
        <fieldset className="mt-4">
          <legend className="text-xs font-semibold text-[#29483a]">Pagamento simulado</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['PIX', 'CARTAO', 'BOLETO'] as const).map((method) => <label key={method} className={`cursor-pointer rounded-md border p-2.5 text-center text-xs font-semibold ${paymentMethod === method ? 'border-[#438966] bg-[#edf5eb] text-[#276342]' : 'border-[var(--line)] text-[#52655b]'}`}>
              <input className="sr-only" type="radio" name="payment" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} />
              {method === 'CARTAO' ? 'Cartão' : method}
            </label>)}
          </div>
        </fieldset>
        {error && <div className="mt-4"><Feedback message={error} /></div>}
        <button type="button" onClick={() => void confirmPayment()} disabled={submitting} className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
          <CircleDollarSign size={16} aria-hidden="true" />{submitting ? 'Processando...' : 'Pagar e ir para minhas inscrições'}
        </button>
        <button type="button" onClick={() => void cancelRegistration()} disabled={submitting} className="mt-2 w-full rounded-md px-4 py-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">Cancelar inscrição</button>
      </div> : <form onSubmit={createRegistration}>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--leaf)]">Etapa 1 de 2</p>
        <h3 className="mt-2 text-lg font-bold text-[var(--forest)]">{competition.nome}</h3>
        <p className="mt-1 text-xs text-[var(--muted)]">{competition.modalidade === 'EQUIPE' ? 'Selecione uma equipe elegível.' : 'A inscrição será feita para sua conta individual.'}</p>
        {competition.modalidade === 'EQUIPE' ? <label className="mt-5 block text-xs font-semibold text-[#29483a]">Equipe
          {loadingTeams ? <span role="status" className="mt-2 block font-normal text-[var(--muted)]">Carregando equipes...</span> : <select required value={teamId} onChange={(event) => setTeamId(event.target.value)} className="mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm font-normal">
            <option value="">Selecione uma equipe</option>
            {eligibleTeams.map((team) => <option key={team.id} value={team.id}>{team.nome} · {team.atletas.length} atleta(s)</option>)}
          </select>}
          {competition.quantidadeMembros && <span className="mt-1 block text-[10px] font-normal text-[var(--muted)]">A competição exige {competition.quantidadeMembros} atletas por equipe.</span>}
        </label> : <p className="mt-5 rounded-md bg-[#f7faf6] p-3 text-sm text-[#52655b]">Participante: sua conta individual</p>}
        <p className="mt-4 flex justify-between text-xs text-[var(--muted)]"><span>Taxa de inscrição</span><strong className="text-sm text-[var(--forest)]">{formatTaxaInscricao(competition.taxa)}</strong></p>
        {error && <div className="mt-4"><Feedback message={error} /></div>}
        {competition.modalidade === 'EQUIPE' && !loadingTeams && eligibleTeams.length === 0 && <div className="mt-4"><Feedback variant="info" message="Nenhuma equipe elegível. Confira o tamanho exigido ou crie uma equipe em Minhas equipes." /></div>}
        <button disabled={submitting || loadingTeams || (competition.modalidade === 'EQUIPE' && !teamId)} className="mt-5 w-full rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{submitting ? 'Criando inscrição...' : 'Continuar para pagamento'}</button>
      </form>}
    </Modal>
  )
}