import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Feedback from '../components/Feedback'
import { api, formatApiError } from '../services/api'
import type { CompeticaoResponse, EquipeResponse, InscricaoResponse, MetodoPagamento } from '../services/api'

export default function Inscricoes() {
  const [competicoes, setCompeticoes] = useState<CompeticaoResponse[]>([])
  const [equipes, setEquipes] = useState<EquipeResponse[]>([])
  const [minhas, setMinhas] = useState<InscricaoResponse[]>([])
  const [selected, setSelected] = useState<CompeticaoResponse | null>(null)
  const [equipeId, setEquipeId] = useState('')
  const [metodo, setMetodo] = useState<MetodoPagamento>('PIX')
  const [pendingPayment, setPendingPayment] = useState<InscricaoResponse | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  async function carregar() {
    setLoading(true)
    setError('')
    try {
      const [abertas, minhasEquipes, inscricoes] = await Promise.all([
        api.competicoes.listar('ABERTA'),
        api.equipes.listar(),
        api.inscricoes.minhas(),
      ])
      setCompeticoes(abertas)
      setEquipes(minhasEquipes)
      setMinhas(inscricoes)
      setSelected((current) => current ? abertas.find((item) => item.id === current.id) ?? null : null)
    } catch (caught) {
      setError(formatApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void carregar() }, [])

  async function inscrever(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    setError('')
    setSuccess('')
    try {
      const response = await api.inscricoes.criar({
        competicaoId: selected.id,
        equipeId: selected.modalidade === 'EQUIPE' ? Number(equipeId) : undefined,
      })
      setPendingPayment(response)
      setSuccess('Inscrição criada. Confirme o pagamento para efetivar a vaga.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function confirmarPagamento() {
    if (!pendingPayment) return
    setError('')
    setSuccess('')
    try {
      await api.inscricoes.pagar(pendingPayment.id, { metodo })
      setPendingPayment(null)
      setSuccess('Pagamento confirmado. Sua vaga foi efetivada.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function cancelar(id: number) {
    if (!window.confirm('Deseja cancelar esta inscrição?')) return
    try {
      await api.inscricoes.cancelar(id)
      setSuccess('Inscrição cancelada.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-emerald-700">Participação</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-950">Inscrições e pagamentos</h1>
      </div>
      <Feedback type="error" message={error} />
      <Feedback message={success} />
      {loading ? <p className="text-sm text-slate-500">Carregando...</p> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <section>
            <h2 className="mb-4 font-semibold text-slate-950">Competições abertas</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {competicoes.map((item) => (
                <button
                  key={item.id}
                  onClick={() => { setSelected(item); setPendingPayment(null); setEquipeId('') }}
                  className={`rounded-xl border p-4 text-left ${selected?.id === item.id ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                >
                  <p className="font-semibold">{item.nome}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.modalidade} · Taxa R$ {Number(item.taxa).toFixed(2)}</p>
                </button>
              ))}
              {competicoes.length === 0 && <p className="col-span-full rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">Nenhuma competição aberta.</p>}
            </div>
          </section>

          <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            {pendingPayment ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Etapa 2 de 2</p>
                <h2 className="mt-2 text-xl font-bold">Confirmar pagamento</h2>
                <p className="mt-2 text-sm text-slate-500">Inscrição #{pendingPayment.id} · R$ {Number(pendingPayment.valor).toFixed(2)}</p>
                <label className="mt-5 block text-sm font-medium text-slate-700">Forma de pagamento
                  <select value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPagamento)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5">
                    <option value="PIX">PIX</option>
                    <option value="CARTAO">Cartão</option>
                    <option value="BOLETO">Boleto</option>
                  </select>
                </label>
                <button onClick={confirmarPagamento} className="mt-5 w-full rounded-lg bg-emerald-900 px-4 py-3 text-sm font-semibold text-white">Confirmar pagamento</button>
              </div>
            ) : selected ? (
              <form onSubmit={inscrever}>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Etapa 1 de 2</p>
                <h2 className="mt-2 text-xl font-bold">{selected.nome}</h2>
                {selected.modalidade === 'EQUIPE' ? (
                  <label className="mt-5 block text-sm font-medium text-slate-700">Equipe
                    <select required value={equipeId} onChange={(e) => setEquipeId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5">
                      <option value="">Selecione uma equipe</option>
                      {equipes.map((equipe) => <option key={equipe.id} value={equipe.id}>{equipe.nome} · {equipe.atletas.length} atleta(s)</option>)}
                    </select>
                  </label>
                ) : (
                  <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Sua inscrição será individual.</p>
                )}
                <p className="mt-4 text-sm text-slate-500">Taxa da inscrição: <strong className="text-slate-900">R$ {Number(selected.taxa).toFixed(2)}</strong></p>
                <button className="mt-5 w-full rounded-lg bg-emerald-900 px-4 py-3 text-sm font-semibold text-white">Criar inscrição</button>
              </form>
            ) : (
              <p className="text-sm text-slate-500">Selecione uma competição para se inscrever.</p>
            )}
          </aside>
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-4 font-semibold text-slate-950">Minhas inscrições</h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {minhas.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 last:border-0">
              <div>
                <p className="font-medium">{item.competicaoNome}</p>
                <p className="mt-1 text-xs text-slate-500">Inscrição #{item.id} · R$ {Number(item.valor).toFixed(2)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-1 text-xs ${item.status === 'CONFIRMADA' ? 'bg-emerald-100 text-emerald-800' : item.status === 'CANCELADA' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'}`}>{item.status}</span>
                {item.status === 'PENDENTE_PAGAMENTO' && (
                  <>
                    <button onClick={() => setPendingPayment(item)} className="text-xs font-semibold text-emerald-800">Pagar</button>
                    <button onClick={() => cancelar(item.id)} className="text-xs font-semibold text-red-600">Cancelar</button>
                  </>
                )}
              </div>
            </div>
          ))}
          {minhas.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Você ainda não possui inscrições.</p>}
        </div>
      </section>
    </div>
  )
}
