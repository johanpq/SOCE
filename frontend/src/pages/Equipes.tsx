import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Feedback from '../components/Feedback'
import { api, formatApiError } from '../services/api'
import type { EquipeResponse } from '../services/api'

function Equipes() {
  const [items, setItems] = useState<EquipeResponse[]>([])
  const [selected, setSelected] = useState<EquipeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [nome, setNome] = useState('')
  const [atletaIds, setAtletaIds] = useState('')

  async function carregar() {
    setLoading(true)
    setError('')
    try {
      const equipes = await api.equipes.listar()
      setItems(equipes)
      if (selected) setSelected(equipes.find((item) => item.id === selected.id) ?? null)
    } catch (caught) {
      setError(formatApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void carregar() }, [])

  function startCreate() {
    setNome('')
    setAtletaIds('')
    setCreating(true)
  }

  function startEdit(item: EquipeResponse) {
    setSelected(item)
    setNome(item.nome)
    setAtletaIds(item.atletas.map((atleta) => atleta.id).join(', '))
    setEditing(true)
  }

  async function salvar(event: FormEvent) {
    event.preventDefault()
    const ids = atletaIds
      .split(',')
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isInteger(value) && value > 0)
    setError('')
    setSuccess('')
    try {
      if (ids.length === 0) throw new Error('Informe pelo menos um ID de atleta.')
      if (editing && selected) {
        await api.equipes.atualizar(selected.id, { nome, atletaIds: ids })
        setSuccess('Equipe atualizada com sucesso.')
      } else {
        await api.equipes.criar({ nome, atletaIds: ids })
        setSuccess('Equipe criada com sucesso.')
      }
      setCreating(false)
      setEditing(false)
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function excluir() {
    if (!selected || !window.confirm('Deseja excluir esta equipe?')) return
    try {
      await api.equipes.excluir(selected.id)
      setSelected(null)
      setEditing(false)
      setSuccess('Equipe excluída.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#176b4a]">Área do competidor</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#153f2e]">Minhas equipes</h1>
          <p className="mt-1 text-xs text-[#738178]">Organize seus times e mantenha os atletas atualizados.</p>
        </div>
        <button onClick={startCreate} className="rounded-md bg-[#216b4b] px-4 py-2.5 text-xs font-semibold text-white">
          + Nova equipe
        </button>
      </div>
      <section className="mb-5 rounded-lg bg-[#153f2e] px-5 py-5 text-white">
        <p className="text-[9px] font-bold uppercase tracking-wide text-[#d3ef75]">Sua equipe, seu próximo desafio</p>
        <h2 className="mt-2 text-2xl font-bold">{items.length} {items.length === 1 ? 'equipe' : 'equipes'} · {items.reduce((total, item) => total + item.atletas.length, 0)} atletas</h2>
        <p className="mt-2 text-xs text-white/70">Gerencie os atletas antes de inscrever uma equipe.</p>
      </section>
      <Feedback type="error" message={error} />
      <Feedback message={success} />

      {(creating || editing) && (
        <section className="mb-6 rounded-lg border border-[#dfe8df] bg-white p-5">
          <h2 className="mb-4 font-semibold text-[#173c2c]">{editing ? 'Gerenciar equipe' : 'Monte sua próxima equipe.'}</h2>
          <form onSubmit={salvar} className="grid gap-4 md:grid-cols-2">
            <label className="text-xs font-semibold text-[#29483a]">Nome da equipe *
              <input required value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-[#29483a]">IDs dos atletas *
              <input required value={atletaIds} onChange={(e) => setAtletaIds(e.target.value)} placeholder="Ex.: 12, 15, 18" className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-2.5 text-sm font-normal" />
              <span className="mt-1 block text-[10px] font-normal text-[#738178]">Separe os IDs por vírgulas. A equipe precisa ter pelo menos um atleta.</span>
            </label>
            <div className="flex gap-2 md:col-span-2">
              <button className="rounded-md bg-[#216b4b] px-4 py-2.5 text-xs font-semibold text-white">Salvar equipe</button>
              <button type="button" onClick={() => { setCreating(false); setEditing(false) }} className="rounded-md border border-[#dfe8df] px-4 py-2.5 text-xs font-semibold">Cancelar</button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className="text-sm text-[#738178]">Carregando...</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="contents">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelected(item)}
                className={`rounded-lg border p-4 text-left transition ${selected?.id === item.id ? 'border-[#438966] bg-[#edf5eb]' : 'border-[#dfe8df] bg-white hover:border-[#9db9a4]'}`}
              >
                <span className="inline-flex rounded-sm bg-[#eaf4e5] px-2 py-1 text-[9px] font-semibold text-[#276342]">Sua equipe</span>
                <p className="mt-2 font-semibold text-[#173c2c]">{item.nome}</p>
                <p className="mt-2 text-xs text-[#52655b]">{item.atletas.length} atletas vinculados</p>
                <div className="mt-3 text-[10px] leading-4 text-[#738178]">{item.atletas.slice(0, 3).map((athlete) => athlete.nome).join(' · ')}{item.atletas.length > 3 ? ` + ${item.atletas.length - 3} atletas` : ''}</div>
                <span className="mt-4 inline-block rounded-md bg-[#216b4b] px-3 py-2 text-[10px] font-semibold text-white">Ver equipe</span>
              </button>
            ))}
            {items.length === 0 && <p className="col-span-full rounded-lg border border-dashed border-[#d1dcd2] py-10 text-center text-sm text-[#738178]">Nenhuma equipe cadastrada.</p>}
          </div>
          {selected ? (
            <section className="rounded-lg border border-[#dfe8df] bg-white p-5 md:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] text-[#738178]">Equipe #{selected.id}</p>
                  <h2 className="mt-1 text-xl font-bold text-[#173c2c]">{selected.nome}</h2>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => startEdit(selected)} className="rounded-md bg-[#216b4b] px-3 py-2 text-xs font-semibold text-white">Editar equipe</button>
                  <button onClick={excluir} className="rounded-md px-3 py-2 text-xs font-semibold text-red-600">Excluir</button>
                </div>
              </div>
              <h3 className="mt-6 border-b border-[#e7eee7] pb-3 text-sm font-semibold">Atletas vinculados</h3>
              <div className="mt-2 divide-y divide-[#edf1ed]">
                {selected.atletas.map((atleta) => (
                  <div key={atleta.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-[#edf3ec] text-xs font-bold text-[#276342]">{atleta.nome.charAt(0).toUpperCase()}</span>
                      <span className="text-sm font-medium text-[#173c2c]">{atleta.nome}</span>
                    </div>
                    <span className="text-xs text-[#738178]">ID {atleta.id}</span>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            items.length > 0 && <p className="grid min-h-36 place-items-center rounded-lg border border-dashed border-[#d1dcd2] text-sm text-[#738178] md:col-span-2">Selecione uma equipe para ver os atletas.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default Equipes
