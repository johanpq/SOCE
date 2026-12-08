# SOCE — Sistema Organizacional de Campeonatos Esportivos

SOCE é uma aplicação web para cadastrar, organizar e acompanhar campeonatos esportivos. O sistema integra usuários, equipes, atletas, inscrições, partidas, pagamentos simulados, classificações e resultados em uma única plataforma.

O projeto foi desenvolvido como trabalho final da disciplina de Análise e Projeto de Sistemas Orientados a Objetos.

## Funcionalidades

- cadastro e autenticação de usuários;
- perfis de usuário e administrador;
- cadastro, consulta, edição e exclusão de equipes próprias;
- vinculação de usuários ativos como atletas das equipes;
- criação, consulta, edição, início e encerramento de competições;
- competições individuais ou por equipe;
- formatos de pontos corridos e chaveamento;
- inscrições individuais ou coletivas;
- inscrições gratuitas ou pagas;
- pagamento simulado por PIX, cartão ou boleto;
- cancelamento de inscrições pendentes;
- geração de partidas para pontos corridos;
- registro de placares e cálculo da classificação;
- determinação do resultado final;
- ativação, desativação e exclusão de usuários por administradores.

## Tecnologias

### Backend

- Java 17;
- Spring Boot 4;
- Spring Web MVC;
- Spring Security com JWT;
- Spring Data JPA / Hibernate;
- PostgreSQL;
- Maven Wrapper.

### Frontend

- Next.js 16;
- React 19;
- TypeScript;
- Tailwind CSS 4;
- `react-brackets`.

## Arquitetura

O backend segue uma arquitetura em camadas:

- `controller`: entrada das requisições HTTP;
- `service`: regras de negócio e coordenação dos casos de uso;
- `repository`: persistência com Spring Data JPA;
- `model`: entidades JPA e enumerações do domínio;
- `dto`: objetos de entrada e saída da API;
- `config`: segurança, JWT e CORS;
- `exception`: exceções de negócio e tratamento global de erros.

O frontend utiliza App Router do Next.js e separa:

- `frontend/src/app`: páginas e rotas;
- `frontend/src/components`: componentes e telas;
- `frontend/src/lib`: comunicação com a API e sessão do usuário.

## Estrutura do domínio

- `Usuario`: usuário autenticável e participante individual;
- `Participante`: superclasse abstrata de usuário e equipe;
- `Equipe`: grupo de atletas com proprietário;
- `Competicao`: evento, formato, modalidade, taxa e estado;
- `Inscricao`: participação de usuário ou equipe;
- `Pagamento`: registro do pagamento simulado;
- `Partida`: confronto entre participantes;
- `Classificacao`: pontuação e estatísticas dos participantes;
- `Resultado`: resultado final da competição.

## Pré-requisitos

- JDK 17 ou superior;
- Node.js 20 ou superior;
- npm;
- PostgreSQL ou banco PostgreSQL compatível;
- Git.

Não é necessário instalar Maven separadamente, pois o projeto inclui `mvnw` e `mvnw.cmd`.

## Configuração do banco de dados

Crie um arquivo `.env` na raiz do projeto:

```dotenv
DB_URL=jdbc:postgresql://HOST:PORT/DATABASE
DB_USERNAME=usuario
DB_PASSWORD=senha
JWT_SECRET=uma-chave-secreta-com-pelo-menos-32-caracteres
JWT_EXPIRATION_SECONDS=3600
DB_POOL_MAX_SIZE=5
DB_POOL_MIN_IDLE=2
```

O arquivo [`src/main/resources/application.properties.example`](src/main/resources/application.properties.example) contém todas as configurações utilizadas pelo Spring Boot.

Quando a URL utilizar o pooler transacional do Supabase, mantenha esta configuração:

```properties
spring.datasource.hikari.data-source-properties.prepareThreshold=0
```

## Configuração do frontend

Crie `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Não coloque senhas, JWT ou chaves privadas no frontend.

## Executando o projeto

### Backend

Na raiz do projeto:

```bash
./mvnw spring-boot:run
```

No Windows:

```powershell
mvnw.cmd spring-boot:run
```

A API ficará disponível em:

```text
http://localhost:8080
```

### Docker e Render

O `Dockerfile` na raiz compila o backend com Java 17 e empacota a aplicação em uma imagem de execução. Para testar localmente:

```bash
docker build -t soce-backend .
docker run --rm -p 8080:8080 \
  -e DB_URL='jdbc:postgresql://HOST:PORT/DATABASE' \
  -e DB_USERNAME='usuario' \
  -e DB_PASSWORD='senha' \
  -e JWT_SECRET='uma-chave-secreta-com-pelo-menos-32-caracteres' \
  soce-backend
```

Para implantar no Render, crie um **Web Service** conectado ao repositório e selecione **Docker** como ambiente. O Render usará o `Dockerfile` da raiz. Configure no serviço as variáveis `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` e `JWT_SECRET` com os dados do banco PostgreSQL e uma chave JWT própria. Configure `APP_CORS_ALLOWED_ORIGINS` como `https://soce-delta.vercel.app` (somente a origem, sem `/login`). O frontend publicado deve usar `NEXT_PUBLIC_API_URL=https://soce.onrender.com`; após alterar essa variável na Vercel, faça um novo build/deploy.

Durante o build, o Docker copia `application.properties.example` para `application.properties`, pois o arquivo local `application.properties` é ignorado pelo Git e não é enviado ao Render. Assim, a imagem contém as referências às variáveis de ambiente sem incluir credenciais.

O servidor escuta a porta informada pelo Render (`PORT`); localmente, usa `8080` como padrão. Não use `localhost` na URL do banco hospedado: informe o endereço de rede fornecido pelo provedor do PostgreSQL.

## Implantação em produção

A aplicação está publicada e o frontend se comunica com a API de produção:

- **Frontend:** [https://soce-delta.vercel.app](https://soce-delta.vercel.app)
- **Backend/API:** [https://soce.onrender.com](https://soce.onrender.com)
- **Banco de dados:** PostgreSQL hospedado no Supabase.

O frontend usa `NEXT_PUBLIC_API_URL=https://soce.onrender.com`. No backend, configure `APP_CORS_ALLOWED_ORIGINS=https://soce-delta.vercel.app` no Render para permitir chamadas originadas pelo frontend publicado. Credenciais do banco e `JWT_SECRET` devem ser mantidos nas variáveis privadas do serviço, nunca no frontend ou no repositório.

### Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A aplicação ficará disponível em:

```text
http://localhost:3000
```

## Rotas do frontend

| Rota | Função |
|---|---|
| `/login` | Autenticação |
| `/register` | Cadastro de usuário |
| `/competicoes` | Listagem e filtros de competições |
| `/competicoes/nova` | Criação de competição |
| `/competicoes/[id]` | Detalhes, classificação, partidas e resultados |
| `/competicoes/[id]/editar` | Edição pelo organizador ou administrador |
| `/equipes` | Criação e gestão de equipes |
| `/inscricoes` | Inscrições e pagamentos simulados |
| `/admin/usuarios` | Gestão administrativa de usuários |

## Principais endpoints

### Autenticação

| Método | Endpoint | Acesso |
|---|---|---|
| `POST` | `/auth/register` | Público |
| `POST` | `/auth/login` | Público |

### Competições

| Método | Endpoint | Acesso |
|---|---|---|
| `GET` | `/api/competicoes` | Público |
| `GET` | `/api/competicoes/{id}` | Público |
| `POST` | `/api/competicoes` | Usuário autenticado |
| `PUT` | `/api/competicoes/{id}` | Organizador ou administrador |
| `DELETE` | `/api/competicoes/{id}` | Organizador ou administrador |
| `PATCH` | `/api/competicoes/{id}/iniciar` | Organizador ou administrador |
| `PATCH` | `/api/competicoes/{id}/encerrar` | Organizador ou administrador |

### Equipes

| Método | Endpoint | Acesso |
|---|---|---|
| `POST` | `/api/equipes` | Usuário autenticado |
| `GET` | `/api/equipes` | Equipes próprias |
| `GET` | `/api/equipes/{id}` | Proprietário |
| `PUT` | `/api/equipes/{id}` | Proprietário |
| `DELETE` | `/api/equipes/{id}` | Proprietário |

Exemplo de criação ou atualização:

```json
{
  "nome": "Equipe Azul",
  "atletaIds": [1, 2]
}
```

A equipe deve possuir pelo menos um atleta, não pode conter IDs duplicados e só pode ser gerenciada pelo proprietário.

### Inscrições

| Método | Endpoint | Operação |
|---|---|---|
| `POST` | `/api/inscricoes` | Criar inscrição |
| `POST` | `/api/inscricoes/{id}/pagamento` | Confirmar pagamento simulado |
| `PATCH` | `/api/inscricoes/{id}/cancelar` | Cancelar inscrição pendente |
| `GET` | `/api/inscricoes/minhas` | Consultar inscrições próprias |
| `GET` | `/api/inscricoes/competicao/{competicaoId}` | Consultar inscrições da competição |

### Partidas e classificação

| Método | Endpoint | Operação |
|---|---|---|
| `POST` | `/api/competicoes/{id}/partidas/gerar` | Gerar partidas |
| `GET` | `/api/competicoes/{id}/partidas` | Consultar partidas |
| `PUT` | `/api/competicoes/{id}/partidas/{partidaId}/resultado` | Registrar placar |
| `GET` | `/api/competicoes/{id}/classificacao` | Consultar classificação |
| `POST` | `/api/competicoes/{id}/resultado-final` | Finalizar competição |
| `GET` | `/api/competicoes/{id}/resultado-final` | Consultar resultado final |

## Regras de negócio

- uma competição individual não aceita inscrições de equipe;
- uma competição por equipe exige o tamanho de equipe definido no cadastro;
- a equipe precisa ter pelo menos um atleta;
- uma equipe não pode conter atletas duplicados;
- um atleta não pode ter duas inscrições ativas na mesma competição;
- inscrições pagas ficam pendentes até o pagamento simulado;
- inscrições gratuitas são confirmadas automaticamente;
- somente inscrições pendentes podem ser pagas ou canceladas;
- somente o organizador ou um administrador pode gerenciar uma competição;
- somente o proprietário pode gerenciar uma equipe;
- administradores podem ativar, desativar ou excluir contas;
- o registro de placar atualiza a classificação da competição.

## Testes

Execute os testes do backend:

```bash
./mvnw test
```

A suíte atual possui testes de autenticação, JPA, equipes, inscrições, partidas e administração. O último resultado validado foi:

```text
31 testes executados
0 falhas
0 erros
BUILD SUCCESS
```

Compile o frontend:

```bash
cd frontend
npm install
npm run build
```

## Estrutura do repositório

```text
SOCE/
├── src/main/java/br/com/soce/
│   ├── config/
│   ├── controller/
│   ├── dto/
│   ├── exception/
│   ├── model/
│   ├── repository/
│   └── service/
├── src/main/resources/
├── src/test/java/br/com/soce/
├── frontend/
│   ├── src/app/
│   ├── src/components/
│   └── src/lib/
├── pom.xml
├── mvnw
└── mvnw.cmd
```

## Limitações atuais

- o pagamento é simulado e não representa uma operação financeira real;
- não há integração com gateway de pagamento, webhook ou banco;
- o repositório não configura HTTPS local;
- a operação completa de chaveamento depende das partidas cadastradas pelo backend;
- não há envio de notificações por e-mail ou push;
- a integração em produção depende da disponibilidade dos serviços externos de hospedagem e banco de dados.

## Repositório

https://github.com/johanpq/SOCE

## Licença

Consulte o arquivo [`LICENSE`](LICENSE).
