# SOCE

## Backend configuration

Copy `src/main/resources/application.properties.example` to
`src/main/resources/application.properties` and set `DB_URL`, `DB_USERNAME`,
`DB_PASSWORD`, and `JWT_SECRET` in the environment (or the root `.env` file).
When using Supabase's transaction pooler, keep
`spring.datasource.hikari.data-source-properties.prepareThreshold=0` enabled;
the pooler does not preserve PostgreSQL prepared statements between transactions.

## Equipes

As operações abaixo exigem autenticação Bearer. Cada usuário consulta e gerencia apenas as equipes que criou.

| Método | Endpoint | Operação |
|---|---|---|
| `POST` | `/api/equipes` | Criar equipe |
| `GET` | `/api/equipes` | Listar equipes próprias |
| `GET` | `/api/equipes/{id}` | Consultar equipe própria |
| `PUT` | `/api/equipes/{id}` | Atualizar nome e lista de atletas |
| `DELETE` | `/api/equipes/{id}` | Excluir equipe própria |

O corpo de criação e atualização usa IDs de usuários cadastrados como atletas:

```json
{
  "nome": "Equipe Azul",
  "atletaIds": [1, 2]
}
```

A criação exige pelo menos um atleta. A atualização substitui a lista de atletas pelos IDs enviados. As respostas incluem apenas o ID e o nome dos atletas, sem dados pessoais.

## Atletas e competições

`GET /api/atletas` exige autenticação Bearer e retorna somente ID e nome de usuários ativos com perfil `USER`, para seleção nas equipes.

As competições aceitam `dataInicio` e `dataFim` opcionais em `yyyy-MM-dd`; essas datas são persistidas e retornadas em `GET /api/competicoes/{id}`. `taxa: 0` representa uma inscrição gratuita.