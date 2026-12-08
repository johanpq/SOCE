'use client'

import { Bracket, fromRounds, type MatchInput, type RoundInput } from 'react-brackets'
import { CalendarDays, ClipboardList, Medal, Pencil, Trophy, Users } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Feedback from '@/components/Feedback'
import Modal from '@/components/Modal'
import RegistrationModal from '@/components/RegistrationModal'
import { api, apiErrorMessage, formatDataCompeticao, formatTaxaInscricao, type Atleta, type Classificacao, type Competicao, type Partida, type ResultadoFinal } from '@/lib/api'
import { readSession, type Session } from '@/lib/session'

type Tab = 'CLASSIFICACAO' | 'CHAVEAMENTO' | 'PARTIDAS' | 'RESULTADO'

function makeBracket(matches: Partida[]) {
  const grouped = new Map<number, Partida[]>()
  for (const match of matches) grouped.set(match.rodada, [...(grouped.get(match.rodada) ?? []), match])
  const rounds: RoundInput[] = [...grouped.entries()].sort(([a], [b]) => a - b).map(([number, roundMatches], index, all) => ({
    name: all.length === 1 ? 'Final' : index === all.length - 1 ? 'Final' : index === all.length - 2 ? 'Semifinal' : `Rodada ${number}`,
    matches: roundMatches.map((match): MatchInput => {
      const winner = match.status !== 'FINALIZADA'
        ? null
        : match.golsMandante !== null && match.golsVisitante !== null
          ? match.golsMandante === match.golsVisitante ? null : match.golsMandante > match.golsVisitante ? 0 : 1
          : match.mandanteId && !match.visitanteId ? 0 : !match.mandanteId && match.visitanteId ? 1 : null
      return {
        id: `partida-${match.id}`,
        participants: [
          { id: String(match.mandanteId ?? `vazio-${match.id}-a`), name: match.mandanteNome ?? 'A definir', score: match.golsMandante ?? undefined },
          { id: String(match.visitanteId ?? `vazio-${match.id}-b`), name: match.visitanteNome ?? 'A definir', score: match.golsVisitante ?? undefined },
        ],
        winner: winner as 0 | 1 | null,
      }
    }),
  }))
  return fromRounds(rounds, { kind: 'bracket' })
}

function StandingsTable({ rows }: { rows: Classificacao[] }) {
  if (rows.length === 0) return <p className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-10 text-center text-sm text-[var(--muted)]">A classificação ainda não está disponível.</p>
  return <div className="overflow-x-auto rounded-lg border border-[var(--line)] bg-white">
    <table className="w-full min-w-[640px] text-left text-xs">
      <thead className="border-b border-[#e7eee7] bg-[#fafcf9] text-[10px] font-bold uppercase tracking-wide text-[#74847a]">
        <tr><th scope="col" className="px-3 py-3">Pos.</th><th scope="col" className="px-3 py-3">Participante</th><th scope="col" className="px-3 py-3">J</th><th scope="col" className="px-3 py-3">V</th><th scope="col" className="px-3 py-3">E</th><th scope="col" className="px-3 py-3">D</th><th scope="col" className="px-3 py-3">SG</th><th scope="col" className="px-3 py-3">Pts</th></tr>
      </thead>
      <tbody>{rows.map((row) => <tr key={row.participanteId} className="border-b border-[#edf1ed] last:border-0">
        <td className="px-3 py-3 font-bold">{row.posicao}</td><td className="max-w-64 truncate px-3 py-3 font-semibold text-[var(--forest)]">{row.participanteNome}</td><td className="px-3 py-3">{row.jogos}</td><td className="px-3 py-3">{row.vitorias}</td><td className="px-3 py-3">{row.empates}</td><td className="px-3 py-3">{row.derrotas}</td><td className="px-3 py-3">{row.saldoGols}</td><td className="px-3 py-3 font-black">{Number(row.pontos).toFixed(0)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export default function CompetitionDetailPage() {
  const params = useParams<{ id: string }>()
  const id = Number(params?.id)
  const [competition, setCompetition] = useState<Competicao | null>(null)
  const [standings, setStandings] = useState<Classificacao[]>([])
  const [matches, setMatches] = useState<Partida[]>([])
  const [registeredPeople, setRegisteredPeople] = useState<Atleta[]>([])
  const [hasActiveRegistration, setHasActiveRegistration] = useState(false)
  const [registrationStatusLoaded, setRegistrationStatusLoaded] = useState(false)
  const [finalResult, setFinalResult] = useState<ResultadoFinal | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [tab, setTab] = useState<Tab>('CLASSIFICACAO')
  const [scoreMatch, setScoreMatch] = useState<Partida | null>(null)
  const [homeScore, setHomeScore] = useState('')
  const [awayScore, setAwayScore] = useState('')
  const [registering, setRegistering] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    if (!Number.isInteger(id) || id < 1) {
      setError('Competição não encontrada.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    setRegistrationStatusLoaded(false)
    try {
      const item = await api.competicoes.buscar(id)
      setCompetition(item)
      const [table, games, registrations, competitors] = await Promise.all([
        api.classificacao.listar(id),
        api.partidas.listar(id),
        api.inscricoes.minhas(),
        api.competicoes.participantes(id),
      ])
      setStandings(table)
      setMatches(games)
      setRegisteredPeople(competitors)
      setHasActiveRegistration(registrations.some(
        (registration) => registration.competicaoId === id && registration.status !== 'CANCELADA',
      ))
      setRegistrationStatusLoaded(true)
      if (item.status === 'ENCERRADA') {
        try {
          setFinalResult(await api.classificacao.resultado(id))
        } catch {
          setFinalResult(null)
        }
      } else setFinalResult(null)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { setSession(readSession()); void load() }, [id])
  useEffect(() => {
    if (competition) setTab(competition.tipo === 'CHAVEAMENTO' ? 'CHAVEAMENTO' : 'CLASSIFICACAO')
  }, [competition?.id])

  const canManage = Boolean(competition && session && (session.perfil === 'ADMIN' || session.usuarioId === competition.organizadorId))
  const tabs: { id: Tab; label: string }[] = competition?.tipo === 'CHAVEAMENTO'
    ? [{ id: 'CHAVEAMENTO', label: 'Chaveamento' }, { id: 'RESULTADO', label: 'Resultados' }]
    : [{ id: 'CLASSIFICACAO', label: 'Classificação' }, { id: 'PARTIDAS', label: 'Partidas' }, { id: 'RESULTADO', label: 'Resultados' }]
  const bracket = useMemo(() => makeBracket(matches), [matches])

  async function generateMatches() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.partidas.gerar(id)
      setNotice('Partidas geradas com sucesso.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  async function saveScore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!scoreMatch) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.partidas.salvarResultado(id, scoreMatch.id, { golsMandante: Number(homeScore), golsVisitante: Number(awayScore) })
      setScoreMatch(null)
      setNotice('Placar salvo. A classificação foi atualizada.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  async function finalize() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.classificacao.finalizar(id)
      setFinalResult(result)
      setTab('RESULTADO')
      setNotice('Resultado final confirmado pelo servidor.')
      await load()
      setFinalResult(result)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p role="status" className="py-16 text-center text-sm text-[var(--muted)]">Carregando competição...</p>
  if (error && !competition) return <Feedback message={error} />
  if (!competition) return null

  return <>
    <Link href="/competicoes" className="mb-4 inline-block text-xs font-semibold text-[var(--leaf)] hover:underline">← Todas as competições</Link>
    <section className={`rounded-lg px-5 py-5 text-white sm:px-8 sm:py-7 ${competition.status === 'ENCERRADA' ? 'bg-[#704044]' : 'bg-[var(--forest)]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--lime)]">{competition.modalidade === 'EQUIPE' ? 'Equipe' : 'Individual'} · {competition.tipo === 'PONTOS_CORRIDOS' ? 'Pontos corridos' : 'Chaveamento'}</p>
          <h1 className="mt-3 text-2xl font-black sm:text-3xl">{competition.nome}</h1>
          <p className="mt-2 text-xs text-white/75">{competition.descricao || (competition.status === 'ABERTA' ? 'Inscrições abertas' : competition.status === 'EM_ANDAMENTO' ? 'Em andamento' : 'Encerrada')}</p>
          {competition.status === 'ENCERRADA' && <p className="mt-2 inline-flex rounded-sm bg-white/15 px-2 py-1 text-[10px] font-bold uppercase">Encerrada · somente visualização</p>}
          <p className="mt-2 text-xs text-white/75">Inscrição: {formatTaxaInscricao(competition.taxa)}</p>
          {(competition.dataInicio || competition.dataFim) && <p className="mt-1 text-xs text-white/75">
            {competition.dataInicio && `Início: ${formatDataCompeticao(competition.dataInicio)}`}
            {competition.dataInicio && competition.dataFim && ' · '}
            {competition.dataFim && `Término: ${formatDataCompeticao(competition.dataFim)}`}
          </p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {competition.status === 'ABERTA' && registrationStatusLoaded && !hasActiveRegistration && <button type="button" onClick={() => setRegistering(true)} className="rounded-md bg-[var(--lime)] px-4 py-2.5 text-xs font-bold text-[var(--forest-deep)]">Inscrever-se</button>}
          {canManage && competition.status !== 'ENCERRADA' && <Link href={`/competicoes/${competition.id}/editar`} aria-label="Editar competição" className="grid size-10 place-items-center rounded-md border border-white/30 text-white hover:bg-white/10"><Pencil size={16} aria-hidden="true" /></Link>}
        </div>
      </div>
    </section>
    <section className="mt-5 border-y border-[var(--line)] py-4">
      <div className="mb-3 flex items-center gap-2"><Users size={17} className="text-[var(--leaf)]" aria-hidden="true" /><h2 className="text-sm font-bold text-[var(--forest)]">Inscritos confirmados</h2><span className="text-xs text-[var(--muted)]">{registeredPeople.length}</span></div>
      {registeredPeople.length === 0 ? <p className="text-xs text-[var(--muted)]">Ainda não há participantes confirmados.</p> : <ul className="grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">{registeredPeople.map((person) => <li key={person.id} className="truncate text-xs font-medium text-[#29483a]">{person.nome}</li>)}</ul>}
    </section>
    {error && <div className="mt-4"><Feedback message={error} /></div>}
    {notice && <div className="mt-4"><Feedback message={notice} variant="success" /></div>}
    <div className="mt-5 flex gap-1 overflow-x-auto border-b border-[var(--line)]" role="tablist" aria-label="Informações da competição">
      {tabs.map((item) => <button key={item.id} id={`tab-${item.id}`} type="button" role="tab" aria-selected={tab === item.id} aria-controls="competition-tab-panel" onClick={() => setTab(item.id)} className={`shrink-0 border-b-2 px-4 py-3 text-xs font-bold ${tab === item.id ? 'border-[var(--leaf)] text-[var(--forest)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--forest)]'}`}>{item.label}</button>)}
    </div>
    <section id="competition-tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-5">
      {tab === 'CLASSIFICACAO' && <div>
        <div className="mb-3 flex items-center gap-2"><Trophy size={17} className="text-[var(--leaf)]" aria-hidden="true" /><h2 className="font-bold text-[var(--forest)]">Classificação</h2></div>
        <StandingsTable rows={standings} />
      </div>}
      {tab === 'CHAVEAMENTO' && <div>
        <div className="mb-3 flex items-center gap-2"><Trophy size={17} className="text-[var(--leaf)]" aria-hidden="true" /><h2 className="font-bold text-[var(--forest)]">Chaveamento</h2></div>
        {matches.length ? <div className="bracket-shell min-w-0 overflow-x-auto rounded-lg border border-[var(--line)] bg-white p-3 sm:p-5">
          <Bracket stage={bracket} compact="bracket" classNames={{ match: 'rounded-md border border-[#dfe8df] bg-white shadow-sm', participant: 'flex min-w-48 justify-between gap-5 px-3 py-2 text-xs text-[#173c2c] data-winner:font-bold data-winner:text-[#216b4b]', connector: 'stroke-[#9db9a4]' }} />
        </div> : <Feedback variant="info" message="Ainda não há confrontos para exibir. O backend atual não oferece geração de chaveamento; a visualização aparecerá quando houver partidas cadastradas." />}
      </div>}
      {tab === 'PARTIDAS' && <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div className="flex items-center gap-2"><CalendarDays size={17} className="text-[var(--leaf)]" aria-hidden="true" /><h2 className="font-bold text-[var(--forest)]">Partidas e resultados</h2></div>
          {canManage && competition.status === 'EM_ANDAMENTO' && matches.length === 0 && <button type="button" disabled={busy} onClick={() => void generateMatches()} className="rounded-md bg-[#216b4b] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-60">{busy ? 'Gerando...' : 'Gerar partidas'}</button>}
          {canManage && competition.status === 'EM_ANDAMENTO' && matches.length > 0 && matches.every((match) => match.status === 'FINALIZADA') && <button type="button" disabled={busy} onClick={() => void finalize()} className="rounded-md bg-[#216b4b] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-60">Encerrar e calcular resultado</button>}
        </div>
        {matches.length === 0 ? <p className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-10 text-center text-sm text-[var(--muted)]">Nenhuma partida gerada.</p> : <div className="grid gap-3 lg:grid-cols-2">
          {matches.map((match) => <article key={match.id} className="rounded-lg border border-[var(--line)] bg-white p-4">
            <div className="mb-3 flex justify-between text-[10px] uppercase tracking-wide text-[var(--muted)]"><span>Rodada {match.rodada}</span><span>{match.status === 'FINALIZADA' ? 'Finalizada' : 'Agendada'}</span></div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
              <span className="truncate text-xs font-bold text-[var(--forest)]">{match.mandanteNome ?? 'A definir'}</span>
              <span className="min-w-16 rounded-md bg-[#f3f6f2] px-2 py-2 text-sm font-black text-[var(--forest)]">{match.golsMandante ?? '-'} × {match.golsVisitante ?? '-'}</span>
              <span className="truncate text-xs font-bold text-[var(--forest)]">{match.visitanteNome ?? 'A definir'}</span>
            </div>
            {canManage && competition.status === 'EM_ANDAMENTO' && match.mandanteId && match.visitanteId && (competition.tipo !== 'CHAVEAMENTO' || match.status === 'AGENDADA') && <button type="button" onClick={() => { setScoreMatch(match); setHomeScore(String(match.golsMandante ?? 0)); setAwayScore(String(match.golsVisitante ?? 0)) }} className="mt-3 w-full rounded-md border border-[var(--line)] py-2.5 text-xs font-bold text-[var(--leaf)] hover:bg-[#f4f8f2]">Editar placar</button>}
          </article>)}
        </div>}
      </div>}
      {tab === 'RESULTADO' && <div>
        <div className="mb-3 flex items-center gap-2"><Medal size={17} className="text-[var(--leaf)]" aria-hidden="true" /><h2 className="font-bold text-[var(--forest)]">Resultado final</h2></div>
        {finalResult ? <>
          <section className="rounded-lg border border-[#c9dfc7] bg-[#edf5eb] p-5 sm:p-7"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#276342]">Campeão</p><h3 className="mt-2 text-2xl font-black text-[var(--forest)]">{finalResult.campeaoNome ?? 'Resultado sem campeão definido'}</h3></section>
          <h3 className="mb-3 mt-6 text-sm font-bold text-[var(--forest)]">Classificação final</h3><StandingsTable rows={finalResult.classificacaoFinal} />
          <div className="mt-5"><Feedback variant="info" message="A API atual não fornece valores ou distribuição de prêmios para exibição." /></div>
        </> : <div className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-10 text-center"><ClipboardList size={22} className="mx-auto text-[#8ba092]" aria-hidden="true" /><p className="mt-3 text-sm text-[var(--muted)]">O resultado final ainda não foi registrado.</p></div>}
      </div>}
    </section>
    {registering && <RegistrationModal competition={competition} onClose={() => setRegistering(false)} onComplete={() => void load()} />}
    {scoreMatch && <Modal title="Editar placar" onClose={() => setScoreMatch(null)}>
      <p className="mb-4 text-xs text-[var(--muted)]">{competition.nome} · Rodada {scoreMatch.rodada}</p>
      <form onSubmit={saveScore}>
        <div className="grid grid-cols-2 gap-3">
          <label className="rounded-md border border-[var(--line)] bg-[#f7faf6] p-3 text-xs font-bold text-[var(--forest)]">{scoreMatch.mandanteNome}
            <input aria-label={`Placar de ${scoreMatch.mandanteNome}`} type="number" min="0" step="1" required value={homeScore} onChange={(event) => setHomeScore(event.target.value)} className="mt-2 w-full rounded-md border border-[#e3eae2] bg-white px-3 py-3 text-center text-2xl font-black" />
          </label>
          <label className="rounded-md border border-[var(--line)] bg-[#f7faf6] p-3 text-xs font-bold text-[var(--forest)]">{scoreMatch.visitanteNome}
            <input aria-label={`Placar de ${scoreMatch.visitanteNome}`} type="number" min="0" step="1" required value={awayScore} onChange={(event) => setAwayScore(event.target.value)} className="mt-2 w-full rounded-md border border-[#e3eae2] bg-white px-3 py-3 text-center text-2xl font-black" />
          </label>
        </div>
        <p className="mt-3 text-[10px] text-[var(--muted)]">Informe apenas números inteiros a partir de zero.</p>
        <p className="mt-3 rounded-md bg-[#edf5eb] px-3 py-3 text-xs text-[#276342]">Ao salvar, a classificação será atualizada automaticamente.</p>
        {error && <div className="mt-3"><Feedback message={error} /></div>}
        <div className="mt-4 flex flex-col gap-2">
          <button disabled={busy} className="rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? 'Salvando...' : 'Salvar placar'}</button>
          <button type="button" onClick={() => setScoreMatch(null)} className="rounded-md border border-[var(--line)] px-4 py-3 text-sm font-semibold text-[var(--forest)]">Cancelar</button>
        </div>
      </form>
    </Modal>}
  </>
}