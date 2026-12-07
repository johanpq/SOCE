'use client'

import { Pencil, Plus, Trash2, UserRound, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import Feedback from '@/components/Feedback'
import Modal from '@/components/Modal'
import { api, apiErrorMessage, type Atleta, type Equipe } from '@/lib/api'

export default function TeamsPage() {
  const [items, setItems] = useState<Equipe[]>([])
  const [availableAthletes, setAvailableAthletes] = useState<Atleta[]>([])
  const [selected, setSelected] = useState<Equipe | null>(null)
  const [editing, setEditing] = useState<Equipe | null | false>(false)
  const [name, setName] = useState('')
  const [athleteIds, setAthleteIds] = useState<number[]>([])
  const [loadingAthletes, setLoadingAthletes] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const teams = await api.equipes.listar()
      setItems(teams)
      setSelected((current) => current ? teams.find((team) => team.id === current.id) ?? null : null)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  function openForm(team?: Equipe) {
    setError('')
    setName(team?.nome ?? '')
    setAthleteIds(team?.atletas.map((athlete) => athlete.id) ?? [])
    setEditing(team ?? null)
    setLoadingAthletes(true)
    void api.atletas.listar().then(setAvailableAthletes).catch((caught: unknown) => setError(apiErrorMessage(caught))).finally(() => setLoadingAthletes(false))
  }

  function toggleAthlete(id: number, checked: boolean) {
    setError('')
    setAthleteIds((current) => checked
      ? current.includes(id) ? current : [...current, id]
      : current.filter((value) => value !== id))
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (athleteIds.length === 0) {
      setError('Adicione ao menos um atleta antes de salvar a equipe.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const editId = editing && typeof editing === 'object' ? editing.id : undefined
      const saved = await api.equipes.salvar({ nome: name.trim(), atletaIds: athleteIds }, editId)
      setSelected(saved)
      setEditing(false)
      setNotice(editing ? 'Equipe atualizada.' : 'Equipe criada.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  async function remove(team: Equipe) {
    if (!window.confirm(`Excluir a equipe “${team.nome}”?`)) return
    setError('')
    try {
      await api.equipes.excluir(team.id)
      setSelected(null)
      setNotice('Equipe excluída.')
      await load()
    } catch (caught) {
      setError(apiErrorMessage(caught))
    }
  }

  const editingTeam = editing && typeof editing === 'object' ? editing : null

  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">Área do competidor</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--forest)]">Minhas equipes</h1>
          <p className="mt-1 text-xs text-[var(--muted)]">Gerencie seus times e atletas vinculados.</p>
        </div>
        <button type="button" onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-md bg-[#216b4b] px-4 py-3 text-xs font-bold text-white">
          <Plus size={15} aria-hidden="true" /> Nova equipe
        </button>
      </header>
      <section className="mb-5 rounded-lg bg-[var(--forest)] px-5 py-5 text-white">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--lime)]">Sua equipe, seu próximo desafio</p>
        <h2 className="mt-2 text-2xl font-bold">{items.length} {items.length === 1 ? 'equipe' : 'equipes'} · {items.reduce((count, team) => count + team.atletas.length, 0)} atletas</h2>
      </section>
      {error && <div className="mb-4"><Feedback message={error} /></div>}
      {notice && <div className="mb-4"><Feedback message={notice} variant="success" /></div>}
      {loading ? <p role="status" className="py-10 text-center text-sm text-[var(--muted)]">Carregando equipes...</p> : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#cbd8cc] bg-white py-14 text-center">
          <Users size={24} className="mx-auto text-[#8ba092]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[var(--forest)]">Nenhuma equipe cadastrada.</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Crie uma equipe para participar de competições.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {items.map((team) => <button key={team.id} type="button" onClick={() => setSelected(team)} aria-pressed={selected?.id === team.id} className={`rounded-lg border p-4 text-left ${selected?.id === team.id ? 'border-[#438966] bg-[#edf5eb]' : 'border-[var(--line)] bg-white hover:border-[#9db9a4]'}`}>
              <span className="text-[9px] font-bold uppercase tracking-wide text-[#276342]">Sua equipe</span>
              <span className="mt-1 block font-bold text-[var(--forest)]">{team.nome}</span>
              <span className="mt-1 block text-xs text-[var(--muted)]">{team.atletas.length} atletas vinculados</span>
            </button>)}
          </div>
          {selected && <section className="rounded-lg border border-[var(--line)] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-[10px] text-[var(--muted)]">Equipe #{selected.id}</p><h2 className="mt-1 text-xl font-bold text-[var(--forest)]">{selected.nome}</h2></div>
              <div className="flex gap-2">
                <button type="button" onClick={() => openForm(selected)} aria-label="Editar equipe" title="Editar equipe" className="rounded-md border border-[var(--line)] p-2 text-[var(--forest)] hover:bg-[#f4f8f2]"><Pencil size={16} aria-hidden="true" /></button>
                <button type="button" onClick={() => void remove(selected)} aria-label="Excluir equipe" title="Excluir equipe" className="rounded-md border border-red-100 p-2 text-red-700 hover:bg-red-50"><Trash2 size={16} aria-hidden="true" /></button>
              </div>
            </div>
            <h3 className="mt-6 border-b border-[#e7eee7] pb-3 text-sm font-bold text-[var(--forest)]">Atletas vinculados</h3>
            <ul className="divide-y divide-[#edf1ed]">
              {selected.atletas.map((athlete) => <li key={athlete.id} className="flex items-center justify-between gap-3 py-3">
                <span className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#edf3ec] text-xs font-bold text-[#276342]"><UserRound size={16} aria-hidden="true" /></span><span className="truncate text-sm font-semibold">{athlete.nome}</span></span>
                <span className="text-xs text-[var(--muted)]">ID {athlete.id}</span>
              </li>)}
            </ul>
          </section>}
        </div>
      )}
      {editing !== false && <Modal title={editingTeam ? 'Editar equipe' : 'Criar equipe'} onClose={() => setEditing(false)}>
        <form onSubmit={save} className="space-y-4">
          {error && <Feedback message={error} />}
          <label className="block text-xs font-semibold text-[#29483a]">Nome da equipe
            <input required maxLength={255} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-md border border-[#d9e3da] px-3 py-3 text-sm font-normal" />
          </label>
          <fieldset>
            <legend className="text-xs font-semibold text-[#29483a]">Atletas da equipe *</legend>
            <p className="mt-1 text-[10px] leading-4 text-[var(--muted)]">Selecione os atletas cadastrados que farão parte da equipe.</p>
            {loadingAthletes ? <p role="status" className="mt-3 text-xs text-[var(--muted)]">Carregando atletas...</p> : availableAthletes.length === 0
              ? <p className="mt-3 text-xs text-[var(--muted)]">Nenhum atleta disponível.</p>
              : <div className="mt-3 max-h-48 space-y-1 overflow-y-auto rounded-md border border-[var(--line)] p-2">
                {availableAthletes.map((athlete) => <label key={athlete.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-xs text-[#29483a] hover:bg-[#f4f8f2]">
                  <input type="checkbox" checked={athleteIds.includes(athlete.id)} onChange={(event) => toggleAthlete(athlete.id, event.target.checked)} className="size-4 accent-[#216b4b]" />
                  <span className="min-w-0 flex-1 truncate">{athlete.nome}</span><span className="text-[10px] text-[var(--muted)]">#{athlete.id}</span>
                </label>)}
              </div>}
            <div className="mt-3 flex flex-wrap gap-2">
              {athleteIds.map((id) => {
                const athlete = availableAthletes.find((item) => item.id === id) ?? editingTeam?.atletas.find((item) => item.id === id)
                return <span key={id} className="inline-flex items-center gap-2 rounded-md bg-[#edf5eb] px-2.5 py-1.5 text-xs font-semibold text-[#276342]">{athlete?.nome ?? `Atleta ${id}`}<button type="button" onClick={() => toggleAthlete(id, false)} aria-label={`Remover atleta ${id}`} className="text-[#52655b]">×</button></span>
              })}
              {athleteIds.length === 0 && <span className="text-xs text-[var(--muted)]">Nenhum atleta adicionado.</span>}
            </div>
          </fieldset>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setEditing(false)} className="rounded-md border border-[var(--line)] px-4 py-3 text-sm font-semibold">Cancelar</button>
            <button disabled={saving || loadingAthletes || athleteIds.length === 0} className="rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Salvando...' : 'Salvar equipe'}</button>
          </div>
        </form>
      </Modal>}
    </>
  )
}