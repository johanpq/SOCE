'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import Feedback from '@/components/Feedback'
import { api, apiErrorMessage, type Competicao, type CompeticaoInput, type Modalidade, type TipoCompeticao } from '@/lib/api'

const fieldClass = 'mt-1.5 w-full rounded-md border border-[#d9e3da] bg-white px-3 py-3 text-sm text-[#173c2c]'

export default function CompetitionForm({ initial }: { initial?: Competicao }) {
  const router = useRouter()
  const [form, setForm] = useState({
    nome: initial?.nome ?? '',
    descricao: initial?.descricao ?? '',
    dataInicio: initial?.dataInicio ?? '',
    dataFim: initial?.dataFim ?? '',
    tipo: initial?.tipo ?? 'PONTOS_CORRIDOS' as TipoCompeticao,
    modalidade: initial?.modalidade ?? 'INDIVIDUAL' as Modalidade,
    quantidadeMembros: initial?.quantidadeMembros?.toString() ?? '',
    taxa: initial?.taxa.toString() ?? '0',
  })
  const [gratuita, setGratuita] = useState(initial?.taxa === 0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)
    const body: CompeticaoInput = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim() || undefined,
      dataInicio: form.dataInicio || undefined,
      dataFim: form.dataFim || undefined,
      tipo: form.tipo,
      modalidade: form.modalidade,
      quantidadeMembros: form.modalidade === 'EQUIPE' ? Number(form.quantidadeMembros) : undefined,
      taxa: gratuita ? 0 : Number(form.taxa),
    }
    try {
      const saved = await api.competicoes.salvar(body, initial?.id)
      router.replace(`/competicoes/${saved.id}`)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-4xl">
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">Competições / {initial ? 'Editar' : 'Nova'}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--forest)]">{initial ? 'Editar competição' : 'Criar competição'}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Defina o formato, a modalidade e os dados de inscrição.</p>
      </header>
      {error && <div className="mb-5"><Feedback message={error} /></div>}
      <form onSubmit={submit} className="grid gap-6 rounded-lg border border-[var(--line)] bg-white p-5 sm:p-7 lg:grid-cols-[1fr_260px]">
        <div className="space-y-5">
          <label className="block text-xs font-semibold text-[#29483a]">Nome da competição
            <input required maxLength={255} value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} className={fieldClass} />
          </label>
          <label className="block text-xs font-semibold text-[#29483a]">Descrição
            <textarea maxLength={2000} rows={3} value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} className={fieldClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#29483a]">Data de início
              <input type="date" value={form.dataInicio} onChange={(event) => setForm({ ...form, dataInicio: event.target.value })} className={fieldClass} />
            </label>
            <label className="block text-xs font-semibold text-[#29483a]">Data de término
              <input type="date" value={form.dataFim} onChange={(event) => setForm({ ...form, dataFim: event.target.value })} className={fieldClass} />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-[#29483a]">Modalidade</legend>
            <div className="grid grid-cols-2 gap-3">
              {([['INDIVIDUAL', 'Individual', 'Cada atleta compete por si.'], ['EQUIPE', 'Equipe', 'Inscreva um time e seus atletas.']] as const).map(([value, title, caption]) => (
                <label key={value} className={`cursor-pointer rounded-md border p-3 ${form.modalidade === value ? 'border-[#438966] bg-[#edf5eb]' : 'border-[var(--line)]'}`}>
                  <input className="sr-only" type="radio" name="modalidade" value={value} checked={form.modalidade === value} onChange={() => setForm({ ...form, modalidade: value })} />
                  <span className="block text-sm font-semibold text-[var(--forest)]">{title}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-[var(--muted)]">{caption}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-[#29483a]">Formato de disputa</legend>
            <div className="grid grid-cols-2 gap-3">
              {([['PONTOS_CORRIDOS', 'Pontos corridos', 'Classificação por pontos.'], ['CHAVEAMENTO', 'Chaveamento', 'Confrontos eliminatórios.']] as const).map(([value, title, caption]) => (
                <label key={value} className={`cursor-pointer rounded-md border p-3 ${form.tipo === value ? 'border-[#438966] bg-[#edf5eb]' : 'border-[var(--line)]'}`}>
                  <input className="sr-only" type="radio" name="tipo" value={value} checked={form.tipo === value} onChange={() => setForm({ ...form, tipo: value })} />
                  <span className="block text-sm font-semibold text-[var(--forest)]">{title}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-[var(--muted)]">{caption}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {form.modalidade === 'EQUIPE' && (
            <label className="block text-xs font-semibold text-[#29483a]">Atletas por equipe
              <input required type="number" min="1" step="1" value={form.quantidadeMembros} onChange={(event) => setForm({ ...form, quantidadeMembros: event.target.value })} className={fieldClass} />
            </label>
          )}
          <fieldset>
            <legend className="mb-2 text-xs font-semibold text-[#29483a]">Inscrição</legend>
            <label className="flex items-center gap-2 text-xs font-medium text-[#29483a]">
              <input type="checkbox" checked={gratuita} onChange={(event) => setGratuita(event.target.checked)} className="size-4 accent-[#216b4b]" />
              Inscrição gratuita
            </label>
            <label className="mt-3 block text-xs font-semibold text-[#29483a]">Taxa de inscrição (R$)
              <input required={!gratuita} disabled={gratuita} type="number" min="0" step="0.01" value={gratuita ? '0' : form.taxa} onChange={(event) => setForm({ ...form, taxa: event.target.value })} className={`${fieldClass} disabled:cursor-not-allowed disabled:bg-[#f3f6f2] disabled:text-[var(--muted)]`} />
            </label>
          </fieldset>
        </div>
        <aside className="flex flex-col justify-between rounded-md bg-[#f4f8f2] p-4">
          <div>
            <p className="text-sm font-bold text-[var(--forest)]">Pronto para começar?</p>
            <ol className="mt-4 space-y-3 text-xs leading-5 text-[var(--muted)]">
              <li><span className="mr-2 font-bold text-[var(--leaf)]">01</span>Escolha modalidade e formato de disputa.</li>
              <li><span className="mr-2 font-bold text-[var(--leaf)]">02</span>Defina a taxa e, se necessário, o tamanho das equipes.</li>
              <li><span className="mr-2 font-bold text-[var(--leaf)]">03</span>Como organizador, você poderá acompanhar os resultados.</li>
            </ol>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <button disabled={saving} className="rounded-md bg-[#216b4b] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Salvando...' : initial ? 'Salvar alterações' : 'Criar competição'}</button>
            <button type="button" onClick={() => router.back()} className="rounded-md border border-[var(--line)] bg-white px-4 py-3 text-sm font-semibold text-[var(--forest)]">Cancelar</button>
          </div>
        </aside>
      </form>
    </section>
  )
}