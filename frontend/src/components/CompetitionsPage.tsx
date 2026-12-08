'use client'

import { ArrowRight, Plus, Search, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Feedback from '@/components/Feedback'
import { api, apiErrorMessage, formatDataCompeticao, formatTaxaInscricao, type Competicao, type StatusCompeticao } from '@/lib/api'
import { readSession } from '@/lib/session'

function statusLabel(status: StatusCompeticao) {
  return { ABERTA: 'Inscrições abertas', EM_ANDAMENTO: 'Em andamento', ENCERRADA: 'Encerrada' }[status]
}

export default function CompetitionsPage() {
  const [items, setItems] = useState<Competicao[]>([])
  const [status, setStatus] = useState<StatusCompeticao | ''>('')
  const [modalidade, setModalidade] = useState<'TODAS' | 'INDIVIDUAL' | 'EQUIPE'>('TODAS')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [identity, setIdentity] = useState<{ usuarioId: number; perfil: string } | null>(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setItems(await api.competicoes.listar(status || undefined))
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { setIdentity(readSession()); void load() }, [status])

  async function start(item: Competicao) {
    setError('')
    setNotice('')
    try {
      await api.competicoes.iniciar(item.id)
      setNotice('Competição iniciada.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    }
  }

  async function remove(item: Competicao) {
    if (!window.confirm(`Excluir “${item.nome}”? Esta ação não pode ser desfeita.`)) return
    setError('')
    try {
      await api.competicoes.excluir(item.id)
      setNotice('Competição excluída.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    }
  }

  const filtered = items.filter((item) => {
    const textMatches = `${item.nome} ${item.descricao ?? ''}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))
    return textMatches && (modalidade === 'TODAS' || item.modalidade === modalidade)
  })

  return (
    <>
      <section className="mb-8 rounded-lg bg-[var(--forest)] px-5 py-6 text-white sm:px-8 sm:py-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--lime)]">Temporada 2026</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">O jogo começa aqui.</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Encontre uma competição, reúna sua equipe e entre em campo.</p>
      </section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">Explore</p>
          <h2 className="mt-1 text-2xl font-bold text-[var(--forest)]">Competições</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">{filtered.length} encontradas</p>
        </div>
        <Link href="/competicoes/nova" className="inline-flex items-center gap-2 rounded-md bg-[#216b4b] px-4 py-3 text-xs font-bold text-white hover:bg-[#18583c]">
          <Plus size={15} aria-hidden="true" /> Criar competição
        </Link>
      </div>
      {error && <div className="mb-4"><Feedback message={error} /></div>}
      {notice && <div className="mb-4"><Feedback message={notice} variant="success" /></div>}
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px_190px]">
        <label className="relative block">
          <span className="sr-only">Buscar competição</span>
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#74847a]" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar competição..." className="w-full rounded-md border border-[var(--line)] bg-white py-3 pl-9 pr-3 text-xs" />
        </label>
        <label><span className="sr-only">Filtrar modalidade</span>
          <select value={modalidade} onChange={(event) => setModalidade(event.target.value as typeof modalidade)} className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-3 text-xs">
            <option value="TODAS">Todas as modalidades</option><option value="INDIVIDUAL">Individual</option><option value="EQUIPE">Equipe</option>
          </select>
        </label>
        <label><span className="sr-only">Filtrar status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as StatusCompeticao | '')} className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-3 text-xs">
            <option value="">Todos os status</option><option value="ABERTA">Inscrições abertas</option><option value="EM_ANDAMENTO">Em andamento</option><option value="ENCERRADA">Encerrada</option>
          </select>
        </label>
      </div>
      {loading ? <p role="status" className="py-10 text-center text-sm text-[var(--muted)]">Carregando competições...</p> : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-14 text-center">
          <Trophy size={24} className="mx-auto text-[#8ba092]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[var(--forest)]">Nenhuma competição encontrada.</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Ajuste os filtros ou crie uma competição.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const canManage = Boolean(identity && (identity.perfil === 'ADMIN' || identity.usuarioId === item.organizadorId))
            return (
              <article key={item.id} className={`flex flex-col rounded-lg border p-4 ${item.status === 'ENCERRADA' ? 'border-[#d9c4c4] bg-[#fbf4f3]' : 'border-[var(--line)] bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-sm px-2 py-1 text-[9px] font-bold ${item.status === 'ABERTA' ? 'bg-[#eaf4e5] text-[#276342]' : item.status === 'EM_ANDAMENTO' ? 'bg-[#edf1ea] text-[#486a56]' : 'bg-[#f0f1ef] text-[#65736a]'}`}>{statusLabel(item.status)}</span>
                  <span className="text-[10px] font-medium text-[#74847a]">{item.modalidade === 'EQUIPE' ? 'Equipe' : 'Individual'}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--forest)]">{item.nome}</h3>
                <p className="mt-1 min-h-10 text-xs leading-5 text-[var(--muted)]">{item.descricao || `${item.tipo === 'PONTOS_CORRIDOS' ? 'Pontos corridos' : 'Chaveamento'}${item.quantidadeMembros ? ` · ${item.quantidadeMembros} atletas por equipe` : ''}`}</p>
                {(item.dataInicio || item.dataFim) && <p className="mt-2 text-[10px] text-[var(--muted)]">{item.dataInicio && `Início: ${formatDataCompeticao(item.dataInicio)}`}{item.dataInicio && item.dataFim && ' · '}{item.dataFim && `Término: ${formatDataCompeticao(item.dataFim)}`}</p>}
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf1ed] pt-3 text-xs">
                  <div><dt className="text-[#74847a]">Formato</dt><dd className="mt-1 font-semibold text-[#29483a]">{item.tipo === 'PONTOS_CORRIDOS' ? 'Pontos corridos' : 'Chaveamento'}</dd></div>
                  <div><dt className="text-[#74847a]">Inscrição</dt><dd className="mt-1 font-semibold text-[#29483a]">{formatTaxaInscricao(item.taxa)}</dd></div>
                </dl>
                <Link href={`/competicoes/${item.id}`} className="mt-5 inline-flex items-center justify-between rounded-md border border-[var(--line)] px-3 py-2.5 text-xs font-bold text-[var(--forest)] hover:bg-[#f4f8f2]">
                  Ver competição <ArrowRight size={14} aria-hidden="true" />
                </Link>
                {canManage && item.status !== 'ENCERRADA' && <div className="mt-3 flex gap-2 border-t border-[#edf1ed] pt-3">
                  {item.status === 'ABERTA' && <button type="button" onClick={() => void start(item)} className="rounded px-2 py-2 text-[10px] font-semibold text-[#276342] hover:bg-[#eaf4e5]">Iniciar</button>}
                  <button type="button" onClick={() => void remove(item)} className="rounded px-2 py-2 text-[10px] font-semibold text-red-700 hover:bg-red-50">Excluir</button>
                </div>}
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}