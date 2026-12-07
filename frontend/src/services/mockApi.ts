import { ApiError } from './apiError'
import type {
  ApiErrorPayload,
  AtualizarStatusUsuarioRequest,
  ClassificacaoResponse,
  CompeticaoRequest,
  CompeticaoResponse,
  EquipeRequest,
  EquipeResponse,
  InscricaoRequest,
  InscricaoResponse,
  PagamentoRequest,
  PartidaResponse,
  ResultadoFinalResponse,
  ResultadoPartidaRequest,
  StatusCompeticao,
  UsuarioAdminResponse,
} from './api'

const DEMO_MODE_KEY = 'soce_demo_mode'
const DEMO_DATA_KEY = 'soce_demo_data'

interface DemoData {
  competicoes: CompeticaoResponse[]
  equipes: EquipeResponse[]
  inscricoes: InscricaoResponse[]
  partidas: PartidaResponse[]
  partidasCompeticao: Record<string, number>
  classificacoes: Record<string, ClassificacaoResponse[]>
  resultados: Record<string, ResultadoFinalResponse>
  usuarios: UsuarioAdminResponse[]
}

interface Participant {
  id: number
  nome: string
}

export function isDemoMode(): boolean {
  return localStorage.getItem(DEMO_MODE_KEY) === 'true'
}

function demoToken(): string {
  const claims = {
    sub: 'rafael@soce.local',
    usuarioId: 1,
    perfil: 'ADMIN',
    iss: 'soce-demo',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
  }
  const encoded = btoa(JSON.stringify(claims))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  return `demo.${encoded}.local`
}

export function activateDemoMode(): string {
  localStorage.setItem(DEMO_MODE_KEY, 'true')
  if (!localStorage.getItem(DEMO_DATA_KEY)) {
    localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(seedData()))
  }
  return demoToken()
}

export function deactivateDemoMode(): void {
  localStorage.removeItem(DEMO_MODE_KEY)
}

function seedData(): DemoData {
  const usuarios: UsuarioAdminResponse[] = [
    { id: 1, nome: 'Rafael Admin', email: 'rafael@soce.local', tipoUsuario: 'ADMIN', ativo: true },
    { id: 2, nome: 'Johan Queiroz', email: 'johan@soce.local', tipoUsuario: 'USER', ativo: true },
    { id: 3, nome: 'Ana Costa', email: 'ana@soce.local', tipoUsuario: 'USER', ativo: true },
    { id: 4, nome: 'Pedro Silva', email: 'pedro@soce.local', tipoUsuario: 'USER', ativo: true },
    { id: 5, nome: 'Marina Lima', email: 'marina@soce.local', tipoUsuario: 'USER', ativo: true },
    { id: 6, nome: 'Lucas Alves', email: 'lucas@soce.local', tipoUsuario: 'USER', ativo: false },
    { id: 7, nome: 'Beatriz Melo', email: 'beatriz@soce.local', tipoUsuario: 'USER', ativo: true },
    { id: 8, nome: 'Rafael Dias', email: 'rafael.dias@soce.local', tipoUsuario: 'USER', ativo: true },
  ]
  const equipes: EquipeResponse[] = [
    { id: 201, nome: 'Atlética Sertão', atletas: [2, 3, 4].map((id) => athlete(usuarios, id)) },
    { id: 202, nome: 'Campus Vôlei', atletas: [5, 6, 7].map((id) => athlete(usuarios, id)) },
    { id: 203, nome: 'Unidos FC', atletas: [2, 7, 8].map((id) => athlete(usuarios, id)) },
  ]
  const competicoes: CompeticaoResponse[] = [
    { id: 1, nome: 'Copa Integração 2026', descricao: 'Temporada de pontos corridos do campus.', tipo: 'PONTOS_CORRIDOS', modalidade: 'EQUIPE', quantidadeMembros: 3, taxa: 120, status: 'EM_ANDAMENTO', organizadorId: 1 },
    { id: 2, nome: 'Liga do Campus', descricao: 'Inscrições abertas para a nova temporada.', tipo: 'PONTOS_CORRIDOS', modalidade: 'EQUIPE', quantidadeMembros: 3, taxa: 80, status: 'ABERTA', organizadorId: 1 },
    { id: 3, nome: 'Open Universitário', descricao: 'Chaveamento individual para todos os níveis.', tipo: 'CHAVEAMENTO', modalidade: 'INDIVIDUAL', quantidadeMembros: null, taxa: 35, status: 'ABERTA', organizadorId: 1 },
    { id: 4, nome: 'Torneio Eliminatório', descricao: 'Semifinais e final do torneio de demonstração.', tipo: 'CHAVEAMENTO', modalidade: 'INDIVIDUAL', quantidadeMembros: null, taxa: 25, status: 'EM_ANDAMENTO', organizadorId: 1 },
    { id: 5, nome: 'Copa de Outono', descricao: 'Campeonato encerrado com classificação final.', tipo: 'PONTOS_CORRIDOS', modalidade: 'INDIVIDUAL', quantidadeMembros: null, taxa: 20, status: 'ENCERRADA', organizadorId: 1 },
  ]
  const inscricoes: InscricaoResponse[] = [
    ...[201, 202, 203].map((_, index) => enrollment(
      900 + index,
      1,
      competicoes[0].nome,
      equipes[index],
      'CONFIRMADA',
      120,
    )),
    ...[201, 202].map((_, index) => enrollment(
      910 + index,
      2,
      competicoes[1].nome,
      equipes[index],
      'CONFIRMADA',
      80,
    )),
    ...[3, 4, 5, 6].map((id, index) => enrollment(
      920 + index,
      3,
      competicoes[2].nome,
      athlete(usuarios, id),
      'CONFIRMADA',
      35,
    )),
    ...[3, 4, 5, 6].map((id, index) => enrollment(
      930 + index,
      4,
      competicoes[3].nome,
      athlete(usuarios, id),
      'CONFIRMADA',
      25,
    )),
    ...[3, 4, 5].map((id, index) => enrollment(
      940 + index,
      5,
      competicoes[4].nome,
      athlete(usuarios, id),
      'CONFIRMADA',
      20,
    )),
  ]
  const partidas: PartidaResponse[] = [
    { id: 1001, rodada: 1, mandanteId: 201, mandanteNome: 'Atlética Sertão', visitanteId: 202, visitanteNome: 'Campus Vôlei', golsMandante: 3, golsVisitante: 1, status: 'FINALIZADA' },
    { id: 1002, rodada: 1, mandanteId: 203, mandanteNome: 'Unidos FC', visitanteId: 201, visitanteNome: 'Atlética Sertão', golsMandante: null, golsVisitante: null, status: 'AGENDADA' },
    { id: 1003, rodada: 1, mandanteId: 201, mandanteNome: 'Atlética Sertão', visitanteId: 202, visitanteNome: 'Campus Vôlei', golsMandante: null, golsVisitante: null, status: 'AGENDADA' },
    { id: 1004, rodada: 2, mandanteId: 202, mandanteNome: 'Campus Vôlei', visitanteId: 203, visitanteNome: 'Unidos FC', golsMandante: 1, golsVisitante: 0, status: 'FINALIZADA' },
    { id: 1005, rodada: 1, mandanteId: 3, mandanteNome: 'Ana Costa', visitanteId: 4, visitanteNome: 'Pedro Silva', golsMandante: 2, golsVisitante: 0, status: 'FINALIZADA' },
    { id: 1006, rodada: 1, mandanteId: 4, mandanteNome: 'Pedro Silva', visitanteId: 5, visitanteNome: 'Marina Lima', golsMandante: 1, golsVisitante: 1, status: 'FINALIZADA' },
    { id: 1009, rodada: 1, mandanteId: 3, mandanteNome: 'Ana Costa', visitanteId: 4, visitanteNome: 'Pedro Silva', golsMandante: 3, golsVisitante: 1, status: 'FINALIZADA' },
    { id: 1010, rodada: 1, mandanteId: 5, mandanteNome: 'Marina Lima', visitanteId: 6, visitanteNome: 'Lucas Alves', golsMandante: 2, golsVisitante: 0, status: 'FINALIZADA' },
    { id: 1011, rodada: 2, mandanteId: 3, mandanteNome: 'Ana Costa', visitanteId: 5, visitanteNome: 'Marina Lima', golsMandante: null, golsVisitante: null, status: 'AGENDADA' },
  ]
  const partidasCompeticao: Record<string, number> = {
    '1001': 1,
    '1002': 1,
    '1003': 1,
    '1004': 1,
    '1005': 5,
    '1006': 5,
    '1009': 4,
    '1010': 4,
    '1011': 4,
  }
  const classifications = (competitionId: number) => calculateStandings(
    competitionId,
    inscricoes,
    partidas.filter((match) => partidasCompeticao[String(match.id)] === competitionId),
  )

  return {
    competicoes,
    equipes,
    inscricoes,
    partidas,
    partidasCompeticao,
    classificacoes: {
      '1': classifications(1),
      '2': classifications(2),
      '3': classifications(3),
      '4': classifications(4),
      '5': classifications(5),
    },
    resultados: {},
    usuarios,
  }
}

function athlete(users: UsuarioAdminResponse[], id: number) {
  const user = users.find((item) => item.id === id)
  return { id, nome: user?.nome ?? `Atleta ${id}` }
}

function enrollment(
  id: number,
  competicaoId: number,
  competicaoNome: string,
  participant: Participant | EquipeResponse,
  status: InscricaoResponse['status'],
  valor: number,
): InscricaoResponse {
  const isTeam = 'atletas' in participant
  const athletes = isTeam ? participant.atletas : [participant]
  return {
    id,
    competicaoId,
    competicaoNome,
    participanteId: participant.id,
    participanteNome: participant.nome,
    modalidade: isTeam ? 'EQUIPE' : 'INDIVIDUAL',
    valor,
    status,
    dataInicio: new Date().toISOString(),
    dataFinalizacao: status === 'CONFIRMADA' ? new Date().toISOString() : null,
    atletas: athletes,
    pagamento: status === 'CONFIRMADA'
      ? {
          id: id + 10000,
          valor,
          metodo: 'PIX',
          dataPagamento: new Date().toISOString(),
          codigoTransacao: `DEMO-${id}`,
        }
      : null,
  }
}

function parseBody<T>(init: RequestInit): T {
  return init.body ? JSON.parse(String(init.body)) as T : {} as T
}

function readData(): DemoData {
  const stored = localStorage.getItem(DEMO_DATA_KEY)
  if (!stored) {
    const seeded = seedData()
    writeData(seeded)
    return seeded
  }
  try {
    return JSON.parse(stored) as DemoData
  } catch {
    const seeded = seedData()
    writeData(seeded)
    return seeded
  }
}

function writeData(data: DemoData): void {
  localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(data))
}

function fail(status: number, message: string, details?: ApiErrorPayload): never {
  throw new ApiError(status, { erro: message, ...details })
}

function nextId(values: { id: number }[]): number {
  return Math.max(0, ...values.map((item) => item.id)) + 1
}

function currentUserId(): number {
  const token = localStorage.getItem('soce_access_token')
  if (!token) return 1
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return Number(payload.usuarioId) || 1
  } catch {
    return 1
  }
}

function calculateStandings(
  competicaoId: number,
  inscriptions: InscricaoResponse[],
  matches: PartidaResponse[],
): ClassificacaoResponse[] {
  const participants = inscriptions
    .filter((item) => item.competicaoId === competicaoId && item.status === 'CONFIRMADA')
    .map((item) => ({ id: item.participanteId ?? item.id, nome: item.participanteNome ?? 'Participante' }))
  const table = new Map<number, ClassificacaoResponse>()
  for (const participant of participants) {
    if (!table.has(participant.id)) {
      table.set(participant.id, {
        posicao: 0,
        participanteId: participant.id,
        participanteNome: participant.nome,
        jogos: 0,
        vitorias: 0,
        empates: 0,
        derrotas: 0,
        golsPro: 0,
        golsContra: 0,
        saldoGols: 0,
        pontos: 0,
      })
    }
  }
  for (const match of matches.filter((item) => item.status === 'FINALIZADA' && item.golsMandante !== null && item.golsVisitante !== null)) {
    const home = table.get(match.mandanteId)
    const away = table.get(match.visitanteId)
    if (!home || !away) continue
    const homeGoals = match.golsMandante ?? 0
    const awayGoals = match.golsVisitante ?? 0
    home.jogos += 1
    away.jogos += 1
    home.golsPro += homeGoals
    home.golsContra += awayGoals
    away.golsPro += awayGoals
    away.golsContra += homeGoals
    if (homeGoals > awayGoals) {
      home.vitorias += 1
      home.pontos += 3
      away.derrotas += 1
    } else if (homeGoals < awayGoals) {
      away.vitorias += 1
      away.pontos += 3
      home.derrotas += 1
    } else {
      home.empates += 1
      away.empates += 1
      home.pontos += 1
      away.pontos += 1
    }
  }
  return [...table.values()]
    .map((item) => ({ ...item, saldoGols: item.golsPro - item.golsContra }))
    .sort((a, b) => b.pontos - a.pontos || b.vitorias - a.vitorias || b.saldoGols - a.saldoGols || a.participanteNome.localeCompare(b.participanteNome))
    .map((item, index) => ({ ...item, posicao: index + 1 }))
}

function matchesFor(data: DemoData, competicaoId: number): PartidaResponse[] {
  return data.partidas.filter((match) => data.partidasCompeticao[String(match.id)] === competicaoId)
}

function parseId(value: string | undefined): number {
  const id = Number(value)
  if (!Number.isInteger(id) || id < 1) fail(400, 'Identificador inválido')
  return id
}

function getCompetition(data: DemoData, id: number): CompeticaoResponse {
  const item = data.competicoes.find((competition) => competition.id === id)
  if (!item) fail(404, `Competição não encontrada: ${id}`)
  return item
}

function getEnrollment(data: DemoData, id: number): InscricaoResponse {
  const item = data.inscricoes.find((inscription) => inscription.id === id)
  if (!item) fail(404, `Inscrição não encontrada: ${id}`)
  return item
}

function getTeam(data: DemoData, id: number): EquipeResponse {
  const item = data.equipes.find((team) => team.id === id)
  if (!item) fail(404, `Equipe não encontrada: ${id}`)
  return item
}

function execute(path: string, init: RequestInit): unknown {
  const method = (init.method ?? 'GET').toUpperCase()
  const route = path.split('?')[0]
  const params = new URLSearchParams(path.split('?')[1] ?? '')
  const body = parseBody<Record<string, unknown>>(init)
  const data = readData()

  if (route === '/auth/login' && method === 'POST') {
    return { accessToken: demoToken(), tokenType: 'Bearer', expiresIn: 86400 }
  }
  if (route === '/auth/register' && method === 'POST') {
    return { accessToken: demoToken(), tokenType: 'Bearer', expiresIn: 86400 }
  }

  if (route === '/api/competicoes' && method === 'GET') {
    const status = params.get('status') as StatusCompeticao | null
    return data.competicoes.filter((item) => !status || item.status === status)
  }
  if (route === '/api/competicoes' && method === 'POST') {
    const request = body as unknown as CompeticaoRequest
    if (!request.nome?.trim()) fail(400, 'nome: não deve estar em branco')
    if (!request.tipo || !request.modalidade || request.taxa < 0) fail(400, 'Confira os dados obrigatórios da competição')
    if (request.modalidade === 'EQUIPE' && (!request.quantidadeMembros || request.quantidadeMembros < 1)) {
      fail(400, 'quantidadeMembros: informe a quantidade de atletas por equipe')
    }
    const item: CompeticaoResponse = {
      id: nextId(data.competicoes),
      nome: request.nome.trim(),
      descricao: request.descricao ?? null,
      tipo: request.tipo,
      modalidade: request.modalidade,
      quantidadeMembros: request.modalidade === 'EQUIPE' ? request.quantidadeMembros ?? null : null,
      taxa: request.taxa,
      status: 'ABERTA',
      organizadorId: 1,
    }
    data.competicoes.push(item)
    writeData(data)
    return item
  }
  const competitionRoute = route.match(/^\/api\/competicoes\/(\d+)(?:\/(iniciar|encerrar))?$/)
  if (competitionRoute) {
    const id = parseId(competitionRoute[1])
    const item = getCompetition(data, id)
    if (method === 'GET') return item
    if (method === 'PUT') {
      const request = body as unknown as CompeticaoRequest
      Object.assign(item, request, { descricao: request.descricao ?? null })
      writeData(data)
      return item
    }
    if (method === 'DELETE') {
      data.competicoes = data.competicoes.filter((competition) => competition.id !== id)
      data.inscricoes = data.inscricoes.filter((inscription) => inscription.competicaoId !== id)
      data.partidas = data.partidas.filter((match) => data.partidasCompeticao[String(match.id)] !== id)
      data.partidasCompeticao = Object.fromEntries(
        Object.entries(data.partidasCompeticao).filter(([, competitionId]) => competitionId !== id),
      )
      writeData(data)
      return undefined
    }
    if (method === 'PATCH' && competitionRoute[2] === 'iniciar') {
      if (item.status !== 'ABERTA') fail(422, 'A competição não está aberta')
      item.status = 'EM_ANDAMENTO'
      writeData(data)
      return item
    }
    if (method === 'PATCH' && competitionRoute[2] === 'encerrar') {
      if (item.status !== 'EM_ANDAMENTO') fail(422, 'A competição não está em andamento')
      item.status = 'ENCERRADA'
      writeData(data)
      return item
    }
  }

  if (route === '/api/equipes' && method === 'GET') return data.equipes
  if (route === '/api/equipes' && method === 'POST') {
    const request = body as unknown as EquipeRequest
    if (!request.nome?.trim()) fail(400, 'nome: não deve estar em branco')
    const ids = request.atletaIds ?? []
    if (!ids.length) fail(422, 'A equipe deve ter pelo menos um atleta')
    if (new Set(ids).size !== ids.length) fail(422, 'A lista de atletas não pode conter IDs duplicados')
    const athletes = ids.map((id) => {
      const user = data.usuarios.find((candidate) => candidate.id === id)
      if (!user) fail(404, `Atleta não encontrado: ${id}`)
      return { id: user.id, nome: user.nome }
    })
    const team = { id: nextId(data.equipes), nome: request.nome.trim(), atletas: athletes }
    data.equipes.push(team)
    writeData(data)
    return team
  }
  const teamRoute = route.match(/^\/api\/equipes\/(\d+)$/)
  if (teamRoute) {
    const id = parseId(teamRoute[1])
    const team = getTeam(data, id)
    if (method === 'GET') return team
    if (method === 'PUT') {
      const request = body as unknown as EquipeRequest
      if (!request.atletaIds?.length) fail(422, 'A equipe deve ter pelo menos um atleta')
      const athletes = request.atletaIds.map((athleteId) => {
        const user = data.usuarios.find((candidate) => candidate.id === athleteId)
        if (!user) fail(404, `Atleta não encontrado: ${athleteId}`)
        return { id: user.id, nome: user.nome }
      })
      team.nome = request.nome.trim()
      team.atletas = athletes
      writeData(data)
      return team
    }
    if (method === 'DELETE') {
      data.equipes = data.equipes.filter((item) => item.id !== id)
      writeData(data)
      return undefined
    }
  }

  if (route === '/api/inscricoes/minhas' && method === 'GET') {
    return data.inscricoes.filter((item) =>
      item.participanteId === currentUserId() ||
      data.equipes.some((team) => team.id === item.participanteId),
    )
  }
  const competitionEnrollmentRoute = route.match(/^\/api\/inscricoes\/competicao\/(\d+)$/)
  if (competitionEnrollmentRoute && method === 'GET') {
    const id = parseId(competitionEnrollmentRoute[1])
    return data.inscricoes.filter((item) => item.competicaoId === id)
  }
  if (route === '/api/inscricoes' && method === 'POST') {
    const request = body as unknown as InscricaoRequest
    const competition = getCompetition(data, request.competicaoId)
    if (competition.status !== 'ABERTA') fail(422, 'A competição não está aberta')
    let participant: Participant | EquipeResponse
    if (competition.modalidade === 'INDIVIDUAL') {
      if (request.equipeId != null) fail(422, 'Inscrições individuais não aceitam equipe')
      const user = data.usuarios.find((item) => item.id === currentUserId())
      participant = { id: currentUserId(), nome: user?.nome ?? 'Rafael Admin' }
    } else {
      if (request.equipeId == null) fail(422, 'É obrigatório informar uma equipe para esta competição')
      const team = getTeam(data, Number(request.equipeId))
      const expected = competition.quantidadeMembros
      if (expected !== team.atletas.length) fail(422, `A equipe deve ter exatamente ${expected} atletas; atualmente tem ${team.atletas.length}`)
      participant = team
    }
    if (data.inscricoes.some((item) => item.competicaoId === competition.id && item.participanteId === participant.id && item.status !== 'CANCELADA')) {
      fail(409, 'Este participante já está inscrito nesta competição')
    }
    const inscription = enrollment(nextId(data.inscricoes), competition.id, competition.nome, participant, 'PENDENTE_PAGAMENTO', competition.taxa)
    inscription.dataFinalizacao = null
    inscription.pagamento = null
    data.inscricoes.push(inscription)
    writeData(data)
    return inscription
  }
  const inscriptionPayment = route.match(/^\/api\/inscricoes\/(\d+)\/(pagamento|cancelar)$/)
  if (inscriptionPayment) {
    const id = parseId(inscriptionPayment[1])
    const inscription = getEnrollment(data, id)
    if (inscriptionPayment[2] === 'pagamento' && method === 'POST') {
      if (inscription.status !== 'PENDENTE_PAGAMENTO') fail(422, 'A inscrição não está pendente de pagamento')
      const request = body as unknown as PagamentoRequest
      inscription.status = 'CONFIRMADA'
      inscription.dataFinalizacao = new Date().toISOString()
      inscription.pagamento = {
        id: id + 10000,
        valor: inscription.valor,
        metodo: request.metodo,
        dataPagamento: new Date().toISOString(),
        codigoTransacao: `DEMO-${id}`,
      }
      writeData(data)
      return inscription
    }
    if (inscriptionPayment[2] === 'cancelar' && method === 'PATCH') {
      if (inscription.status !== 'PENDENTE_PAGAMENTO') fail(422, 'Somente inscrições pendentes podem ser canceladas')
      inscription.status = 'CANCELADA'
      inscription.dataFinalizacao = new Date().toISOString()
      writeData(data)
      return inscription
    }
  }

  const matchesRoute = route.match(/^\/api\/competicoes\/(\d+)\/partidas(?:\/gerar|\/(\d+)\/resultado)?$/)
  if (matchesRoute) {
    const competitionId = parseId(matchesRoute[1])
    const competition = getCompetition(data, competitionId)
    if (route.endsWith('/partidas') && method === 'GET') {
      return matchesFor(data, competitionId)
    }
    if (route.endsWith('/partidas/gerar') && method === 'POST') {
      if (competition.status !== 'EM_ANDAMENTO') fail(422, 'A competição não está em andamento')
      if (matchesFor(data, competitionId).length) {
        fail(409, 'As partidas desta competição já foram geradas')
      }
      const participants = data.inscricoes
        .filter((item) => item.competicaoId === competitionId && item.status === 'CONFIRMADA')
        .map((item) => ({ id: item.participanteId ?? item.id, nome: item.participanteNome ?? 'Participante' }))
      if (participants.length < 2) fail(422, 'São necessários pelo menos 2 participantes confirmados')
      const pairs = competition.tipo === 'CHAVEAMENTO'
        ? Array.from({ length: Math.floor(participants.length / 2) }, (_, index) => [participants[index * 2], participants[index * 2 + 1]])
        : participants.flatMap((participant, index) =>
            participants.slice(index + 1).map((other) => [participant, other]),
          )
      const created = pairs.map(([home, away], index) => ({
        id: nextId(data.partidas) + index,
        rodada: 1,
        mandanteId: home.id,
        mandanteNome: home.nome,
        visitanteId: away.id,
        visitanteNome: away.nome,
        golsMandante: null,
        golsVisitante: null,
        status: 'AGENDADA' as const,
      }))
      data.partidas.push(...created)
      for (const match of created) data.partidasCompeticao[String(match.id)] = competitionId
      writeData(data)
      return created
    }
    if (matchesRoute[2] && method === 'PUT') {
      const matchId = parseId(matchesRoute[2])
      const match = matchesFor(data, competitionId).find((item) => item.id === matchId)
      if (!match) fail(404, `Partida não encontrada: ${matchId}`)
      const request = body as unknown as ResultadoPartidaRequest
      if (request.golsMandante < 0 || request.golsVisitante < 0) fail(400, 'O placar deve ser zero ou maior')
      match.golsMandante = request.golsMandante
      match.golsVisitante = request.golsVisitante
      match.status = 'FINALIZADA'
      data.classificacoes[String(competitionId)] = calculateStandings(competitionId, data.inscricoes, matchesFor(data, competitionId))
      if (competition.tipo === 'CHAVEAMENTO' && !matchesFor(data, competitionId).some((item) => item.rodada === 2)) {
        const firstRound = matchesFor(data, competitionId).filter((item) => item.rodada === 1)
        if (firstRound.length >= 2 && firstRound.every((item) => item.status === 'FINALIZADA')) {
          const winners = firstRound.map((item) => (item.golsMandante ?? 0) >= (item.golsVisitante ?? 0)
            ? { id: item.mandanteId, nome: item.mandanteNome }
            : { id: item.visitanteId, nome: item.visitanteNome })
          data.partidas.push({
            id: nextId(data.partidas),
            rodada: 2,
            mandanteId: winners[0].id,
            mandanteNome: winners[0].nome,
            visitanteId: winners[1].id,
            visitanteNome: winners[1].nome,
            golsMandante: null,
            golsVisitante: null,
            status: 'AGENDADA',
          })
          data.partidasCompeticao[String(data.partidas[data.partidas.length - 1].id)] = competitionId
        }
      }
      writeData(data)
      return match
    }
  }

  const standingsRoute = route.match(/^\/api\/competicoes\/(\d+)\/(classificacao|resultado-final)$/)
  if (standingsRoute) {
    const id = parseId(standingsRoute[1])
    getCompetition(data, id)
    const type = standingsRoute[2]
    if (type === 'classificacao' && method === 'GET') {
      const rows = calculateStandings(id, data.inscricoes, matchesFor(data, id))
      data.classificacoes[String(id)] = rows
      writeData(data)
      return rows
    }
    if (type === 'resultado-final' && method === 'GET') {
      const result = data.resultados[String(id)]
      if (!result) fail(404, 'Resultado final não encontrado')
      return result
    }
    if (type === 'resultado-final' && method === 'POST') {
      const competition = getCompetition(data, id)
      if (competition.status !== 'EM_ANDAMENTO') fail(422, 'A competição não está em andamento')
      const matches = matchesFor(data, id)
      if (!matches.length || matches.some((item) => item.status !== 'FINALIZADA')) fail(422, 'Todas as partidas devem estar finalizadas')
      const rows = calculateStandings(id, data.inscricoes, matchesFor(data, id))
      if (!rows.length) fail(422, 'A classificação final não está disponível')
      const result = {
        competicaoId: id,
        campeaoId: rows[0].participanteId,
        campeaoNome: rows[0].participanteNome,
        classificacaoFinal: rows,
      }
      competition.status = 'ENCERRADA'
      data.resultados[String(id)] = result
      writeData(data)
      return result
    }
  }

  if (route === '/api/admin/usuarios' && method === 'GET') return data.usuarios
  const adminUserRoute = route.match(/^\/api\/admin\/usuarios\/(\d+)(?:\/status)?$/)
  if (adminUserRoute) {
    const id = parseId(adminUserRoute[1])
    const user = data.usuarios.find((item) => item.id === id)
    if (!user) fail(404, `Usuário não encontrado: ${id}`)
    if (route.endsWith('/status') && method === 'PATCH') {
      const request = body as unknown as AtualizarStatusUsuarioRequest
      user.ativo = request.ativo
      writeData(data)
      return user
    }
    if (method === 'DELETE') {
      if (id === currentUserId()) fail(422, 'Não é possível excluir a própria conta nesta demonstração')
      data.usuarios = data.usuarios.filter((item) => item.id !== id)
      writeData(data)
      return undefined
    }
  }

  fail(404, `Rota de demonstração não encontrada: ${method} ${route}`)
}

export async function mockRequest<T>(path: string, init: RequestInit): Promise<T> {
  return execute(path, init) as T
}
