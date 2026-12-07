import { useEffect, useState } from 'react'
import Feedback from '../components/Feedback'
import { api, formatApiError } from '../services/api'
import type { UsuarioAdminResponse } from '../services/api'

export default function Admin() {
  const [items, setItems] = useState<UsuarioAdminResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function carregar() {
    setLoading(true)
    setError('')
    try {
      setItems(await api.adminUsuarios.listar())
    } catch (caught) {
      setError(formatApiError(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void carregar() }, [])

  async function alterarStatus(usuario: UsuarioAdminResponse) {
    setError('')
    setSuccess('')
    try {
      await api.adminUsuarios.atualizarStatus(usuario.id, { ativo: !usuario.ativo })
      setSuccess(`Conta de ${usuario.nome} atualizada.`)
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  async function excluir(usuario: UsuarioAdminResponse) {
    if (!window.confirm(`Deseja excluir a conta de ${usuario.nome}?`)) return
    setError('')
    setSuccess('')
    try {
      await api.adminUsuarios.excluir(usuario.id)
      setSuccess('Usuário excluído.')
      await carregar()
    } catch (caught) {
      setError(formatApiError(caught))
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-sm font-medium text-emerald-700">Área administrativa</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-950">Gerenciar usuários</h1>
      </div>
      <Feedback type="error" message={error} />
      <Feedback message={success} />
      {loading ? (
        <p className="text-sm text-slate-500">Carregando...</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-slate-100 text-xs text-slate-400">
              <tr>
                <th className="px-5 py-3">Usuário</th>
                <th className="px-5 py-3">Perfil</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((usuario) => (
                <tr key={usuario.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{usuario.nome}</p>
                    <p className="mt-1 text-xs text-slate-500">{usuario.email}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{usuario.tipoUsuario}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-xs ${usuario.ativo ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                      {usuario.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => alterarStatus(usuario)} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
                        {usuario.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button onClick={() => excluir(usuario)} className="rounded-md px-3 py-2 text-xs font-semibold text-red-600">
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Nenhum usuário encontrado.</p>}
        </div>
      )}
    </div>
  )
}
