import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Feedback from '../components/Feedback'
import { api, formatApiError, isDemoMode } from '../services/api'
import type { ClassificacaoResponse, CompeticaoResponse, PartidaResponse, ResultadoFinalResponse } from '../services/api'

export default function Conducao() {
  const [competicoes, setCompeticoes] = useState<CompeticaoResponse[]>([])
  const [selectedId, setSelectedId] = useState<number | ''>('')
  const [partidas, setPartidas] = useState<PartidaResponse[]>([])
  const [classificacao, setClassificacao] = useState<ClassificacaoResponse[]>([])
  const [resultadoFinal, setResultadoFinal] = useState<ResultadoFinalResponse | null>(null)
  const [scorePartida, setScorePartida] = useState<PartidaResponse | null>(null)
  const [golsMandante, setGolsMandante] = useState('0')
  const [golsVisitante, setGolsVisitante] = useState('0')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  async function carregar() {
    setError('')
    try {
      const itens = await api.competicoes.listar()
      setCompeticoes(itens)
      const competitionId = selectedId || itens[0]?.id
      if (competitionId) {
        setSelectedId(competitionId)
        await carregarDados(competitionId)
      }
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function carregarDados(id: number) {
    const [listaPartidas, listaClassificacao] = await Promise.all([
      api.partidas.listar(id),
      api.classificacao.listar(id),
    ])
    setPartidas(listaPartidas)
    setClassificacao(listaClassificacao)
    setResultadoFinal(null)
  }

  useEffect(() => { void carregar() }, [])

  async function alterarCompeticao(id: number) {
    setSelectedId(id)
    setError('')
    setSuccess('')
    try {
      await carregarDados(id)
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function gerarPartidas() {
    if (!selectedId) return
    setError('')
    setSuccess('')
    try {
      await api.partidas.gerar(selectedId)
      setSuccess('Partidas geradas com sucesso.')
      await carregarDados(selectedId)
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function salvarPlacar(event: FormEvent) {
    event.preventDefault()
    if (!selectedId || !scorePartida) return
    setError('')
    setSuccess('')
    try {
      await api.partidas.registrarResultado(selectedId, scorePartida.id, {
        golsMandante: Number(golsMandante),
        golsVisitante: Number(golsVisitante),
      })
      setSuccess('Placar registrado e classificação atualizada.')
      setScorePartida(null)
      await carregarDados(selectedId)
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function finalizarCompeticao() {
    if (!selectedId) return
    setError('')
    setSuccess('')
    try {
      const result = await api.classificacao.finalizar(selectedId)
      setResultadoFinal(result)
      setSuccess(`Competição encerrada. Campeão: ${result.campeaoNome ?? 'não definido'}.`)
      await carregar()
      setResultadoFinal(result)
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  const selected = competicoes.find((item) => item.id === selectedId)

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-emerald-700">Organização</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-950">Partidas e resultados</h1>
      </div>
      <Feedback type="error" message={error} />
      <Feedback message={success} />

      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1 text-sm font-medium text-slate-700">Competição
            <select value={selectedId} onChange={(e) => void alterarCompeticao(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5">
              {competicoes.map((item) => <option key={item.id} value={item.id}>{item.nome} · {item.status}</option>)}
            </select>
          </label>
          {selected?.status === 'EM_ANDAMENTO' && (selected.tipo === 'PONTOS_CORRIDOS' || isDemoMode()) && (
            <button onClick={gerarPartidas} className="rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white">
              Gerar partidas
            </button>
          )}
          {selected?.status === 'EM_ANDAMENTO' && partidas.length > 0 && (
            <button onClick={finalizarCompeticao} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700">
              Encerrar e calcular resultado
            </button>
          )}
        </div>
      </div>

      {selected?.tipo === 'CHAVEAMENTO' && !isDemoMode() ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">Chaveamento</p>
          <p className="mt-2 text-sm text-slate-500">Esta competição utiliza chaveamento. A geração automática ainda não está disponível nesta versão do backend.</p>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <section>
            <h2 className="mb-4 font-semibold">{selected?.tipo === 'CHAVEAMENTO' ? 'Chaveamento · confrontos por rodada' : 'Confrontos'}</h2>
            <div className="space-y-3">
              {partidas.map((partida) => (
                <article key={partida.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex justify-between text-xs text-slate-400">
                    <span>{selected?.tipo === 'CHAVEAMENTO' ? (partida.rodada === 1 ? 'Semifinal' : 'Final') : `Rodada ${partida.rodada}`}</span>
                    <span>{partida.status}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
                    <span className="text-sm font-semibold">{partida.mandanteNome}</span>
                    <button
                      onClick={() => {
                        setScorePartida(partida)
                        setGolsMandante(String(partida.golsMandante ?? 0))
                        setGolsVisitante(String(partida.golsVisitante ?? 0))
                      }}
                      className="min-w-20 rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-900"
                    >
                      {partida.golsMandante ?? '-'} × {partida.golsVisitante ?? '-'}
                    </button>
                    <span className="text-sm font-semibold">{partida.visitanteNome}</span>
                  </div>
                  {selected?.status === 'EM_ANDAMENTO' && (
                    <button
                      onClick={() => {
                        setScorePartida(partida)
                        setGolsMandante(String(partida.golsMandante ?? 0))
                        setGolsVisitante(String(partida.golsVisitante ?? 0))
                      }}
                      className="mt-3 w-full rounded-md border border-slate-200 py-2 text-xs font-semibold text-emerald-800"
                    >
                      Editar placar
                    </button>
                  )}
                </article>
              ))}
              {partidas.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">Nenhuma partida gerada.</p>}
            </div>
          </section>

          <section>
            <h2 className="mb-4 font-semibold">Classificação</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs text-slate-400">
                  <tr>
                    <th className="px-3 py-3">Pos</th>
                    <th className="px-3 py-3">Participante</th>
                    <th className="px-2 py-3">J</th>
                    <th className="px-2 py-3">SG</th>
                    <th className="px-3 py-3">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {classificacao.map((item) => (
                    <tr key={item.participanteId} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-3 font-semibold">{item.posicao}</td>
                      <td className="px-3 py-3 font-medium">{item.participanteNome}</td>
                      <td className="px-2 py-3">{item.jogos}</td>
                      <td className="px-2 py-3">{item.saldoGols}</td>
                      <td className="px-3 py-3 font-bold">{item.pontos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {classificacao.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Sem classificação disponível.</p>}
            </div>
          </section>
          {resultadoFinal && (
            <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 lg:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Resultado final</p>
              <h2 className="mt-2 text-xl font-bold text-emerald-950">Campeão: {resultadoFinal.campeaoNome}</h2>
            </section>
          )}
        </div>
      )}

      {scorePartida && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-slate-950/40 p-5">
          <form onSubmit={salvarPlacar} className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Editar placar</h2>
            <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
              <div>
                <p className="mb-2 text-sm font-semibold">{scorePartida.mandanteNome}</p>
                <input type="number" min="0" required value={golsMandante} onChange={(e) => setGolsMandante(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-xl font-bold" />
              </div>
              <span className="font-bold text-slate-400">×</span>
              <div>
                <p className="mb-2 text-sm font-semibold">{scorePartida.visitanteNome}</p>
                <input type="number" min="0" required value={golsVisitante} onChange={(e) => setGolsVisitante(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-xl font-bold" />
              </div>
            </div>
            <div className="mt-6 flex gap-2">
              <button className="flex-1 rounded-lg bg-emerald-900 py-3 text-sm font-semibold text-white">Salvar resultado</button>
              <button type="button" onClick={() => setScorePartida(null)} className="rounded-lg border border-slate-300 px-4 py-3 text-sm">Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
