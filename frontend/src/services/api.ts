import { deactivateDemoMode, isDemoMode } from './mockApi'
import { ApiError } from './apiError'

export type TipoCompeticao = 'PONTOS_CORRIDOS' | 'CHAVEAMENTO'
export type Modalidade = 'INDIVIDUAL' | 'EQUIPE'
export type StatusCompeticao = 'ABERTA' | 'EM_ANDAMENTO' | 'ENCERRADA'
export type StatusInscricao = 'PENDENTE_PAGAMENTO' | 'CONFIRMADA' | 'CANCELADA'
export type StatusPartida = 'AGENDADA' | 'FINALIZADA'
export type MetodoPagamento = 'PIX' | 'CARTAO' | 'BOLETO'
export type TipoUsuario = 'USER' | 'ADMIN'

export interface RegistroRequest {
  nome: string
  email: string
  cpf: string
  senha: string
}

export interface LoginRequest {
  email: string
  senha: string
}

export interface TokenResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
}

export interface CompeticaoRequest {
  nome: string
  descricao?: string
  tipo: TipoCompeticao
  modalidade: Modalidade
  quantidadeMembros?: number
  taxa: number
}

export interface CompeticaoResponse {
  id: number
  nome: string
  descricao: string | null
  tipo: TipoCompeticao
  modalidade: Modalidade
  quantidadeMembros: number | null
  taxa: number
  status: StatusCompeticao
  organizadorId: number | null
}

export interface EquipeRequest {
  nome: string
  atletaIds: number[]
}

export interface AtletaResponse {
  id: number
  nome: string
}

export interface EquipeResponse {
  id: number
  nome: string
  atletas: AtletaResponse[]
}

export interface InscricaoRequest {
  competicaoId: number
  equipeId?: number
}

export interface PagamentoRequest {
  metodo: MetodoPagamento
}

export interface PagamentoResponse {
  id: number
  valor: number
  metodo: MetodoPagamento
  dataPagamento: string
  codigoTransacao: string
}

export interface InscricaoResponse {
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
  atletas: AtletaResponse[]
  pagamento: PagamentoResponse | null
}

export interface ResultadoPartidaRequest {
  golsMandante: number
  golsVisitante: number
}

export interface PartidaResponse {
  id: number
  rodada: number
  mandanteId: number
  mandanteNome: string
  visitanteId: number
  visitanteNome: string
  golsMandante: number | null
  golsVisitante: number | null
  status: StatusPartida
}

export interface ClassificacaoResponse {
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

export interface ResultadoFinalResponse {
  competicaoId: number
  campeaoId: number | null
  campeaoNome: string | null
  classificacaoFinal: ClassificacaoResponse[]
}

export interface UsuarioAdminResponse {
  id: number
  nome: string
  email: string
  tipoUsuario: TipoUsuario
  ativo: boolean
}

export interface AtualizarStatusUsuarioRequest {
  ativo: boolean
}

export interface ApiErrorPayload {
  erro?: string
  message?: string
  [key: string]: unknown
}

function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  return value !== null
    && typeof value === 'object'
    && !Array.isArray(value)
    && (!('erro' in value) || typeof value.erro === 'string')
    && (!('message' in value) || typeof value.message === 'string')
}

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8080'
const TOKEN_KEY = 'soce_access_token'

export { ApiError, formatApiError } from './apiError'

export function exitDemoMode(): void {
  deactivateDemoMode()
  clearToken()
}

export { isDemoMode }

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  deactivateDemoMode()
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers })
  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let payload: unknown = {}
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }

  if (!response.ok) {
    const errorPayload: ApiErrorPayload = isApiErrorPayload(payload)
      ? payload
      : { message: typeof payload === 'string' ? payload : JSON.stringify(payload) }
    throw new ApiError(response.status, errorPayload)
  }
  return payload as T
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
})

export const api = {
  auth: {
    register: (body: RegistroRequest) =>
      request<TokenResponse>('/auth/register', json(body)),
    login: (body: LoginRequest) =>
      request<TokenResponse>('/auth/login', json(body)),
  },
  competicoes: {
    listar: (status?: StatusCompeticao) =>
      request<CompeticaoResponse[]>(`/api/competicoes${status ? `?status=${status}` : ''}`),
    buscar: (id: number) => request<CompeticaoResponse>(`/api/competicoes/${id}`),
    criar: (body: CompeticaoRequest) =>
      request<CompeticaoResponse>('/api/competicoes', json(body)),
    atualizar: (id: number, body: CompeticaoRequest) =>
      request<CompeticaoResponse>(`/api/competicoes/${id}`, { ...json(body), method: 'PUT' }),
    excluir: (id: number) =>
      request<void>(`/api/competicoes/${id}`, { method: 'DELETE' }),
    iniciar: (id: number) =>
      request<CompeticaoResponse>(`/api/competicoes/${id}/iniciar`, { method: 'PATCH' }),
    encerrar: (id: number) =>
      request<CompeticaoResponse>(`/api/competicoes/${id}/encerrar`, { method: 'PATCH' }),
  },
  equipes: {
    listar: () => request<EquipeResponse[]>('/api/equipes'),
    buscar: (id: number) => request<EquipeResponse>(`/api/equipes/${id}`),
    criar: (body: EquipeRequest) =>
      request<EquipeResponse>('/api/equipes', json(body)),
    atualizar: (id: number, body: EquipeRequest) =>
      request<EquipeResponse>(`/api/equipes/${id}`, { ...json(body), method: 'PUT' }),
    excluir: (id: number) =>
      request<void>(`/api/equipes/${id}`, { method: 'DELETE' }),
  },
  inscricoes: {
    criar: (body: InscricaoRequest) =>
      request<InscricaoResponse>('/api/inscricoes', json(body)),
    pagar: (id: number, body: PagamentoRequest) =>
      request<InscricaoResponse>(`/api/inscricoes/${id}/pagamento`, json(body)),
    cancelar: (id: number) =>
      request<InscricaoResponse>(`/api/inscricoes/${id}/cancelar`, { method: 'PATCH' }),
    minhas: () => request<InscricaoResponse[]>('/api/inscricoes/minhas'),
    porCompeticao: (competicaoId: number) =>
      request<InscricaoResponse[]>(`/api/inscricoes/competicao/${competicaoId}`),
  },
  partidas: {
    gerar: (competicaoId: number) =>
      request<PartidaResponse[]>(`/api/competicoes/${competicaoId}/partidas/gerar`, json({})),
    listar: (competicaoId: number) =>
      request<PartidaResponse[]>(`/api/competicoes/${competicaoId}/partidas`),
    registrarResultado: (competicaoId: number, partidaId: number, body: ResultadoPartidaRequest) =>
      request<PartidaResponse>(
        `/api/competicoes/${competicaoId}/partidas/${partidaId}/resultado`,
        { ...json(body), method: 'PUT' },
      ),
  },
  classificacao: {
    listar: (competicaoId: number) =>
      request<ClassificacaoResponse[]>(`/api/competicoes/${competicaoId}/classificacao`),
    finalizar: (competicaoId: number) =>
      request<ResultadoFinalResponse>(
        `/api/competicoes/${competicaoId}/resultado-final`,
        json({}),
      ),
    resultadoFinal: (competicaoId: number) =>
      request<ResultadoFinalResponse>(`/api/competicoes/${competicaoId}/resultado-final`),
  },
  adminUsuarios: {
    listar: () => request<UsuarioAdminResponse[]>('/api/admin/usuarios'),
    atualizarStatus: (id: number, body: AtualizarStatusUsuarioRequest) =>
      request<UsuarioAdminResponse>(`/api/admin/usuarios/${id}/status`, {
        ...json(body),
        method: 'PATCH',
      }),
    excluir: (id: number) =>
      request<void>(`/api/admin/usuarios/${id}`, { method: 'DELETE' }),
  },
}
