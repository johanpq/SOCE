'use client'

import { useEffect, useState } from 'react'
import Feedback from '@/components/Feedback'
import { api, apiErrorMessage, type UsuarioAdmin } from '@/lib/api'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UsuarioAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setUsers(await api.adminUsuarios.listar())
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  async function toggle(user: UsuarioAdmin) {
    setBusyId(user.id)
    setError('')
    setNotice('')
    try {
      const updated = await api.adminUsuarios.alterarStatus(user.id, !user.ativo)
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item))
      setNotice(`Conta de ${updated.nome} ${updated.ativo ? 'ativada' : 'desativada'}.`)
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setBusyId(null)
    }
  }

  async function remove(user: UsuarioAdmin) {
    if (!window.confirm(`Excluir a conta de ${user.nome}? Esta ação não pode ser desfeita.`)) return
    setBusyId(user.id)
    setError('')
    setNotice('')
    try {
      await api.adminUsuarios.excluir(user.id)
      setUsers((current) => current.filter((item) => item.id !== user.id))
      setNotice('Usuário excluído.')
    } catch (caught) {
      setError(apiErrorMessage(caught))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--leaf)]">Área administrativa</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--forest)]">Gerenciar usuários</h1>
        <p className="mt-1 text-xs text-[var(--muted)]">Dados de perfil e status das contas SOCE.</p>
      </header>
      {error && <div className="mb-4"><Feedback message={error} /></div>}
      {notice && <div className="mb-4"><Feedback message={notice} variant="success" /></div>}
      {loading ? <p role="status" className="py-10 text-center text-sm text-[var(--muted)]">Carregando usuários...</p> : (
        <div className="overflow-hidden rounded-lg border border-[var(--line)] bg-white">
          {users.length === 0 ? <p className="py-14 text-center text-sm text-[var(--muted)]">Nenhum usuário encontrado.</p> : <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#edf1ed] bg-[#fafcf9] text-[10px] font-bold uppercase tracking-wide text-[#74847a]">
                <tr><th scope="col" className="px-5 py-3">Usuário</th><th scope="col" className="px-5 py-3">Perfil</th><th scope="col" className="px-5 py-3">Status</th><th scope="col" className="px-5 py-3 text-right">Ações</th></tr>
              </thead>
              <tbody>
                {users.map((user) => <tr key={user.id} className="border-b border-[#edf1ed] last:border-0">
                  <td className="px-5 py-4"><p className="font-bold text-[var(--forest)]">{user.nome}</p><p className="mt-1 text-xs text-[var(--muted)]">{user.email}</p></td>
                  <td className="px-5 py-4 text-xs text-[#52655b]">{user.tipoUsuario === 'ADMIN' ? 'Administrador' : 'Usuário'}</td>
                  <td className="px-5 py-4"><span className={`rounded-sm px-2 py-1 text-[10px] font-bold ${user.ativo ? 'bg-[#eaf4e5] text-[#276342]' : 'bg-red-50 text-red-700'}`}>{user.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td className="px-5 py-4"><div className="flex justify-end gap-2">
                    <button type="button" disabled={busyId === user.id} onClick={() => void toggle(user)} className="rounded-md border border-[var(--line)] px-3 py-2 text-[10px] font-bold text-[var(--forest)] disabled:opacity-50">{user.ativo ? 'Desativar' : 'Ativar'}</button>
                    <button type="button" disabled={busyId === user.id} onClick={() => void remove(user)} className="rounded-md px-3 py-2 text-[10px] font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">Excluir</button>
                  </div></td>
                </tr>)}
              </tbody>
            </table>
          </div>}
        </div>
      )}
    </>
  )
}