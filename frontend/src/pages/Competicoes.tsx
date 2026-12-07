import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Feedback from '../components/Feedback'
import { api, formatApiError } from '../services/api'
import type { CompeticaoResponse, StatusCompeticao } from '../services/api'

export default function Competicoes() {
  const [items, setItems] = useState<CompeticaoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [status, setStatus] = useState<StatusCompeticao | ''>('')
  const [modalidade, setModalidade] = useState<'TODAS' | 'INDIVIDUAL' | 'EQUIPE'>('TODAS')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState({
    nome: '',
    descricao: '',
    tipo: 'PONTOS_CORRIDOS' as 'PONTOS_CORRIDOS' | 'CHAVEAMENTO',
    modalidade: 'INDIVIDUAL' as 'INDIVIDUAL' | 'EQUIPE',
    quantidadeMembros: '',
    taxa: '0',
  })

  async function carregar(filter: StatusCompeticao | '' = status) {
    setLoading(true)
    setError('')
    try {
      setItems(await api.competicoes.listar(filter || undefined))
    } catch (caught) {
      setError(formatApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void carregar('') }, [])

  async function criar(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    try {
      await api.competicoes.criar({
        nome: form.nome,
        descricao: form.descricao || undefined,
        tipo: form.tipo,
        modalidade: form.modalidade,
        quantidadeMembros: form.modalidade === 'EQUIPE' ? Number(form.quantidadeMembros) : undefined,
        taxa: Number(form.taxa),
      })
      setSuccess('Competição criada com sucesso.')
      setCreating(false)
      setForm({ nome: '', descricao: '', tipo: 'PONTOS_CORRIDOS', modalidade: 'INDIVIDUAL', quantidadeMembros: '', taxa: '0' })
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function iniciar(id: number) {
    setError('')
    setSuccess('')
    try {
      await api.competicoes.iniciar(id)
      setSuccess('Competição iniciada.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function excluir(id: number) {
    if (!window.confirm('Deseja excluir esta competição?')) return
    try {
      await api.competicoes.excluir(id)
      setSuccess('Competição excluída.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  const filteredItems = items.filter((item) => {
    const matchesText = `${item.nome} ${item.descricao ?? ''}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (modalidade === 'TODAS' || item.modalidade === modalidade)
  })

  return (
    <div>
      <section className="mb-7 rounded-xl bg-[#153f2e] px-6 py-7 text-white md:px-8">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#d3ef75]">Temporada 2026</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">O jogo começa aqui.</h1>
        <p className="mt-2 text-sm text-white/75">Encontre sua competição. Reúna sua equipe. Entre em campo.</p>
      </section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#176b4a]">Explore</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#153f2e]">Competições</h2>
          <p className="mt-1 text-xs text-[#738178]">Encontre seu próximo campeonato.</p>
        </div>
        <button onClick={() => setCreating(true)} className="rounded-md bg-[#216b4b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#18583c]">
          + Criar competição
        </button>
      </div>
      <Feedback type="error" message={error} />
      <Feedback message={success} />

      {creating && (
        <section className="mb-7 rounded-lg border border-[#dfe8df] bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase text-[#176b4a]">Competições / Nova</p>
              <h2 className="mt-1 text-xl font-bold text-[#153f2e]">Crie o próximo campeonato.</h2>
            </div>
            <button onClick={() => setCreating(false)} className="text-xs text-[#61746a]">Fechar ×</button>
          </div>
          <form onSubmit={criar} className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(250px,0.85fr)]">
            <div className="space-y-4">
            <label className="block text-xs font-semibold text-[#29483a]">Nome da competição *
              <input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#267553]" />
            </label>
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-[#29483a]">Tipo de participação *</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['EQUIPE', 'Equipe', 'Inscreva um time e seus atletas.'],
                  ['INDIVIDUAL', 'Individual', 'Cada atleta compete por si.'],
                ] as const).map(([value, title, caption]) => (
                  <button type="button" key={value} onClick={() => setForm({ ...form, modalidade: value })} className={`rounded-md border p-3 text-left ${form.modalidade === value ? 'border-[#438966] bg-[#edf5eb]' : 'border-[#dfe8df] bg-white'}`}>
                    <span className="block text-xs font-semibold text-[#173c2c]">{form.modalidade === value ? '● ' : '○ '}{title}</span>
                    <span className="mt-1 block text-[10px] text-[#738178]">{caption}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-[#29483a]">Formato de disputa *</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['PONTOS_CORRIDOS', 'Partidas', 'Classificação por pontos corridos.'],
                  ['CHAVEAMENTO', 'Chaveamento', 'Confrontos eliminatórios.'],
                ] as const).map(([value, title, caption]) => (
                  <button type="button" key={value} onClick={() => setForm({ ...form, tipo: value })} className={`rounded-md border p-3 text-left ${form.tipo === value ? 'border-[#438966] bg-[#edf5eb]' : 'border-[#dfe8df] bg-white'}`}>
                    <span className="block text-xs font-semibold text-[#173c2c]">{form.tipo === value ? '● ' : '○ '}{title}</span>
                    <span className="mt-1 block text-[10px] text-[#738178]">{caption}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            {form.modalidade === 'EQUIPE' && (
              <label className="block text-xs font-semibold text-[#29483a]">Quantidade de membros por equipe *
                <input required type="number" min="1" value={form.quantidadeMembros} onChange={(e) => setForm({ ...form, quantidadeMembros: e.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal" />
              </label>
            )}
            <label className="block text-xs font-semibold text-[#29483a]">Taxa de inscrição *
              <input required type="number" min="0" step="0.01" value={form.taxa} onChange={(e) => setForm({ ...form, taxa: e.target.value })} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#267553]" />
            </label>
            <label className="block text-xs font-semibold text-[#29483a]">Descrição
              <textarea value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} rows={2} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#267553]" />
            </label>
            <div className="flex gap-2">
              <button className="rounded-md bg-[#216b4b] px-4 py-2.5 text-xs font-semibold text-white">Salvar competição</button>
              <button type="button" onClick={() => setCreating(false)} className="rounded-md border border-[#dfe8df] bg-white px-4 py-2.5 text-xs font-semibold text-[#173c2c]">Cancelar</button>
            </div>
            </div>
            <aside className="h-fit rounded-lg border border-[#dfe8df] p-5">
              <h3 className="font-semibold text-[#173c2c]">Tudo pronto para começar?</h3>
              <ol className="mt-4 space-y-4 text-xs leading-5 text-[#738178]">
                <li><span className="mr-2 text-[#61746a]">01</span>Escolha uma modalidade e defina se serão equipes ou participantes individuais.</li>
                <li><span className="mr-2 text-[#61746a]">02</span>Defina um único formato. Partidas e chaveamento têm progressões diferentes.</li>
                <li><span className="mr-2 text-[#61746a]">03</span>Como criador, você pode iniciar a competição e lançar placares.</li>
              </ol>
            </aside>
          </form>
        </section>
      )}

      <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto_auto]">
        <input aria-label="Buscar competição" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar competição..." className="rounded-md border border-[#dfe8df] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#438966]" />
        <select value={modalidade} onChange={(e) => setModalidade(e.target.value as typeof modalidade)} className="rounded-md border border-[#dfe8df] bg-white px-3 py-2.5 text-xs">
          <option value="TODAS">Todas as modalidades</option><option value="INDIVIDUAL">Individual</option><option value="EQUIPE">Equipe</option>
        </select>
        <select aria-label="Filtrar por status" value={status} onChange={(e) => { const value = e.target.value as StatusCompeticao | ''; setStatus(value); void carregar(value) }} className="rounded-md border border-[#dfe8df] bg-white px-3 py-2.5 text-xs">
          <option value="">Todos os status</option><option value="ABERTA">Inscrições abertas</option><option value="EM_ANDAMENTO">Em andamento</option><option value="ENCERRADA">Encerrada</option>
        </select>
      </div>
      <div className="mb-3 text-[10px] text-[#738178]">{filteredItems.length} competições encontradas</div>
      {loading ? (
        <p className="py-10 text-sm text-slate-500">Carregando...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <article key={item.id} className="flex flex-col rounded-lg border border-[#dfe8df] bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`inline-flex rounded-sm px-2 py-1 text-[9px] font-semibold ${item.status === 'ABERTA' ? 'bg-[#eaf4e5] text-[#276342]' : 'bg-[#edf0ed] text-[#61746a]'}`}>{item.status === 'ABERTA' ? 'Inscrições abertas' : item.status.replace('_', ' ')}</span>
                  <h2 className="mt-3 font-semibold text-[#173c2c]">{item.nome}</h2>
                  <p className="mt-1 line-clamp-2 min-h-8 text-xs text-[#738178]">{item.descricao || `${item.modalidade === 'EQUIPE' ? 'Equipe' : 'Individual'} · ${item.tipo === 'PONTOS_CORRIDOS' ? 'Partidas / Pontos corridos' : 'Chaveamento'}`}</p>
                </div>
              </div>
              <div className="mt-3 text-[10px] text-[#738178]">
                {item.modalidade === 'EQUIPE' ? 'Equipe' : 'Individual'} {item.quantidadeMembros ? ` · ${item.quantidadeMembros} atletas/equipe` : ''}
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-bold text-[#173c2c]">R$ {Number(item.taxa).toFixed(2)}</span>
                <span className="text-[9px] text-[#738178]">{item.modalidade === 'EQUIPE' ? 'por equipe' : 'por atleta'}</span>
              </div>
              <div className="mt-auto pt-3">
                <a href="/inscricoes" className="block rounded-md border border-[#dfe8df] px-3 py-2 text-xs font-semibold text-[#173c2c] hover:bg-[#f4f8f2]">Ver detalhes →</a>
              </div>
              {item.status !== 'ENCERRADA' && (
                <div className="mt-3 flex gap-2 border-t border-[#edf1ed] pt-3">
                  {item.status === 'ABERTA' && <button onClick={() => iniciar(item.id)} className="rounded-md bg-[#eaf4e5] px-3 py-2 text-[10px] font-semibold text-[#276342]">Iniciar competição</button>}
                  <button onClick={() => void excluir(item.id)} className="rounded-md px-3 py-2 text-[10px] font-medium text-red-600 hover:bg-red-50">Excluir</button>
                </div>
              )}
            </article>
          ))}
          {filteredItems.length === 0 && <p className="col-span-full rounded-lg border border-dashed border-[#d1dcd2] py-12 text-center text-sm text-[#738178]">Nenhuma competição encontrada.</p>}
        </div>
      )}
    </div>
  )
}
