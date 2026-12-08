import { readSession } from './session'

export type Modalidade = 'INDIVIDUAL' | 'EQUIPE'
export type TipoCompeticao = 'PONTOS_CORRIDOS' | 'CHAVEAMENTO'
export type StatusCompeticao = 'ABERTA' | 'EM_ANDAMENTO' | 'ENCERRADA'
export type StatusInscricao = 'PENDENTE_PAGAMENTO' | 'CONFIRMADA' | 'CANCELADA'
export type MetodoPagamento = 'PIX' | 'CARTAO' | 'BOLETO'

export interface TokenResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
}

export interface Competicao {
  id: number
  nome: string
  descricao: string | null
  dataInicio: string | null
  dataFim: string | null
  tipo: TipoCompeticao
  modalidade: Modalidade
  quantidadeMembros: number | null
  taxa: number
  status: StatusCompeticao
  organizadorId: number | null
}

export interface CompeticaoInput {
  nome: string
  descricao?: string
  dataInicio?: string
  dataFim?: string
  tipo: TipoCompeticao
  modalidade: Modalidade
  quantidadeMembros?: number
  taxa: number
}

export interface Atleta {
  id: number
  nome: string
}

export interface Equipe {
  id: number
  nome: string
  atletas: Atleta[]
}

export interface EquipeInput {
  nome: string
  atletaIds: number[]
}

export interface Classificacao {
  posicao: number
  participanteId: number
  participanteNome: string
  jogos: number
  vitorias: number
  empates: number
  derrotas: number
  golsPro: number
  golsContra: number
  saldoGols: number
  pontos: number
}

export interface Partida {
  id: number
  rodada: number
  mandanteId: number | null
  mandanteNome: string | null
  visitanteId: number | null
  visitanteNome: string | null
  golsMandante: number | null
  golsVisitante: number | null
  status: 'AGENDADA' | 'FINALIZADA'
}

export interface ResultadoFinal {
  competicaoId: number
  campeaoId: number | null
  campeaoNome: string | null
  classificacaoFinal: Classificacao[]
}

export interface Inscricao {
  id: number
  competicaoId: number
  competicaoNome: string
  participanteId: number | null
  participanteNome: string | null
  modalidade: Modalidade
  valor: number
  status: StatusInscricao
  dataInicio: string
  dataFinalizacao: string | null
  atletas: Atleta[]
  pagamento: { valor: number; metodo: MetodoPagamento; dataPagamento: string } | null
}

export interface UsuarioAdmin {
  id: number
  nome: string
  email: string
  tipoUsuario: 'USER' | 'ADMIN'
  ativo: boolean
}

interface ErrorPayload {
  erro?: unknown
  message?: unknown
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const token = readSession()?.accessToken
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers, cache: 'no-store' })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.')
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const body = payload && typeof payload === 'object' ? payload as ErrorPayload : {}
    const message = typeof body.erro === 'string'
      ? body.erro
      : typeof body.message === 'string'
        ? body.message
        : response.status >= 500
          ? 'O servidor não conseguiu concluir a solicitação. Tente novamente mais tarde.'
          : response.status === 403
            ? 'Você não tem permissão para realizar esta ação.'
            : 'Não foi possível concluir a solicitação. Tente novamente.'
    throw new ApiError(response.status, message)
  }
  return payload as T
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
})

export const api = {
  auth: {
    login: (body: { email: string; senha: string }) =>
      request<TokenResponse>('/auth/login', json('POST', body)),
    register: (body: { nome: string; email: string; cpf: string; senha: string }) =>
      request<TokenResponse>('/auth/register', json('POST', body)),
  },
  competicoes: {
    listar: (status?: StatusCompeticao) =>
      request<Competicao[]>(`/api/competicoes${status ? `?status=${status}` : ''}`),
    buscar: (id: number) => request<Competicao>(`/api/competicoes/${id}`),
    participantes: (id: number) => request<Atleta[]>(`/api/competicoes/${id}/participantes`),
    salvar: (body: CompeticaoInput, id?: number) =>
      request<Competicao>(`/api/competicoes${id ? `/${id}` : ''}`, json(id ? 'PUT' : 'POST', body)),
    iniciar: (id: number) => request<Competicao>(`/api/competicoes/${id}/iniciar`, json('PATCH')),
    excluir: (id: number) => request<void>(`/api/competicoes/${id}`, json('DELETE')),
  },
  equipes: {
    listar: () => request<Equipe[]>('/api/equipes'),
    salvar: (body: EquipeInput, id?: number) =>
      request<Equipe>(`/api/equipes${id ? `/${id}` : ''}`, json(id ? 'PUT' : 'POST', body)),
    excluir: (id: number) => request<void>(`/api/equipes/${id}`, json('DELETE')),
  },
  atletas: {
    listar: () => request<Atleta[]>('/api/atletas'),
  },
  inscricoes: {
    criar: (body: { competicaoId: number; equipeId?: number }) =>
      request<Inscricao>('/api/inscricoes', json('POST', body)),
    pagar: (id: number, metodo: MetodoPagamento) =>
      request<Inscricao>(`/api/inscricoes/${id}/pagamento`, json('POST', { metodo })),
    cancelar: (id: number) => request<Inscricao>(`/api/inscricoes/${id}/cancelar`, json('PATCH')),
    minhas: () => request<Inscricao[]>('/api/inscricoes/minhas'),
  },
  partidas: {
    listar: (id: number) => request<Partida[]>(`/api/competicoes/${id}/partidas`),
    gerar: (id: number) => request<Partida[]>(`/api/competicoes/${id}/partidas/gerar`, json('POST')),
    salvarResultado: (competicaoId: number, partidaId: number, body: { golsMandante: number; golsVisitante: number }) =>
      request<Partida>(`/api/competicoes/${competicaoId}/partidas/${partidaId}/resultado`, json('PUT', body)),
  },
  classificacao: {
    listar: (id: number) => request<Classificacao[]>(`/api/competicoes/${id}/classificacao`),
    resultado: (id: number) => request<ResultadoFinal>(`/api/competicoes/${id}/resultado-final`),
    finalizar: (id: number) => request<ResultadoFinal>(`/api/competicoes/${id}/resultado-final`, json('POST')),
  },
  adminUsuarios: {
    listar: () => request<UsuarioAdmin[]>('/api/admin/usuarios'),
    alterarStatus: (id: number, ativo: boolean) =>
      request<UsuarioAdmin>(`/api/admin/usuarios/${id}/status`, json('PATCH', { ativo })),
    excluir: (id: number) => request<void>(`/api/admin/usuarios/${id}`, json('DELETE')),
  },
}

export function apiErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Ocorreu um erro inesperado. Tente novamente.'
}

export function formatTaxaInscricao(valor: number): string {
  return valor === 0 ? 'Gratuita' : `R$ ${Number(valor).toFixed(2)}`
}

export function formatDataCompeticao(data: string | null): string | null {
  return data ? new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR') : null
}

export function dentroDoPrazoDeInscricao(competicao: Competicao, hoje = new Date()): boolean {
  if (competicao.status !== 'ABERTA' || !competicao.dataFim) return competicao.status === 'ABERTA'
  const dataFim = new Date(`${competicao.dataFim}T00:00:00`)
  const dataHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return dataFim >= dataHoje
}