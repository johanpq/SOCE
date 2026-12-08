# SOCE Frontend

Aplicação web construída com Next.js App Router, TypeScript, Tailwind CSS v4 e `react-brackets`.

## Desenvolvimento

```bash
cp .env.example .env.local
npm install
npm run dev
```

Configure `NEXT_PUBLIC_API_URL` com a URL base do backend Spring Boot. O `.env.example` aponta para a API publicada (`https://soce.onrender.com`); para desenvolvimento local, use `http://localhost:8080`. Essa variável contém somente o endereço público da API; não coloque tokens, senhas ou chaves secretas no frontend. Como é uma variável `NEXT_PUBLIC_`, faça um novo build/deploy do frontend após alterá-la.

No Render, configure `APP_CORS_ALLOWED_ORIGINS` no serviço do backend com a origem do frontend, sem caminho: `https://soce-delta.vercel.app`. Para desenvolvimento local, use `http://localhost:3000`. O backend aceita ambas por padrão a partir de `application.properties.example`; o valor definido no Render substitui o padrão.

## Rotas

| Rota | Uso |
|---|---|
| `/login` | Autenticação |
| `/register` | Cadastro |
| `/competicoes` | Grade e filtros de competições |
| `/competicoes/nova` | Criação |
| `/competicoes/[id]` | Detalhe, classificação, chaveamento, partidas e resultados |
| `/competicoes/[id]/editar` | Edição pelo organizador ou ADMIN |
| `/equipes` | Equipes próprias e seus atletas |
| `/inscricoes` | Inscrições e pagamento simulado |
| `/admin/usuarios` | Administração de contas para ADMIN |

## Estrutura

- `src/app`: rotas, layout global e estilos Tailwind.
- `src/components`: shell autenticado e fluxos de interface reutilizáveis.
- `src/lib/api.ts`: cliente HTTP compartilhado, tipagem de DTOs e Bearer JWT.
- `src/lib/session.ts`: persistência de sessão por aba em `sessionStorage`, com expiração.

As rotas protegidas verificam a sessão no cliente para navegação; a autorização definitiva permanece no backend. Mensagens de erro enviadas pela API são exibidas ao usuário, e o token não é enviado a logs.

## Limites atuais da API

- `GET /api/atletas` fornece a lista de atletas ativos para seleção múltipla nas equipes; a API de equipes recebe os IDs no campo `atletaIds`.
- Competições aceitam datas opcionais `dataInicio` e `dataFim` no formato `yyyy-MM-dd`. Uma taxa igual a zero é exibida como inscrição gratuita.
- O backend ainda não gera partidas de chaveamento; a tela usa `react-brackets` para exibir confrontos caso existam, e informa quando não há dados.
- As APIs de partidas permitem registrar placares e calcular o campeão; ainda não expõem operações de presença, avanço de participantes por fase ou edição de vencedores/prêmios.
- A resposta de resultado final contém campeão e classificação, mas não dados de prêmios.