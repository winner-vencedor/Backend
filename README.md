# FutVila Kiaxi - API de Gestão Desportiva

O FutVila Kiaxi é uma API backend para gerir utilizadores, solicitações de adesão e perfis de jogadores de uma equipa de futebol. O projeto organiza autenticação, recuperação de conta e aprovação de jogadores numa aplicação baseada em roles.

## Funcionalidades

- Registo e autenticação de utilizadores.
- Renovação e revogação de refresh tokens.
- Recuperação e alteração de senha por email.
- Consulta do perfil do utilizador autenticado.
- Criação e consulta do estado de solicitações de adesão.
- Listagem e consulta detalhada de solicitações pendentes para administradores.
- Aprovação ou rejeição de solicitações de adesão.
- Criação automática do perfil de jogador e atribuição da role `PLAYER` após aprovação.

## Tecnologias

### Backend

- Node.js
- TypeScript
- Fastify
- Zod
- Argon2
- JSON Web Token
- Nodemailer
- MailDev
- Vitest

### Base de dados

- PostgreSQL
- Drizzle ORM
- Drizzle Kit

### Infraestrutura

- Docker
- Docker Compose

## Arquitetura

O código está organizado por domínio em `auth`, `profile` e `membership-request`. Dentro de cada domínio, as rotas recebem os controllers através de containers de composição. Os controllers tratam pedidos e respostas HTTP; os services aplicam as regras de negócio; os repositories executam operações na base de dados com Drizzle.

As rotas usam schemas Zod para validação e documentação OpenAPI. Os hooks `authenticated` e `isAdmin` protegem rotas privadas no próprio plugin Fastify. Erros de negócio são convertidos em respostas HTTP pelo handler global configurado em `src/app.ts`.

```mermaid
flowchart LR
    Client[Cliente] --> Route[Route]
    Route --> Guard[Guard de autenticação/role]
    Guard --> Controller[Controller]
    Controller --> Service[Service]
    Service --> Repository[Repository]
    Repository --> Database[(PostgreSQL)]
```

## Estrutura de pastas

```text
src/
├── app.ts                 # Configuração e plugins do Fastify
├── server.ts              # Inicialização do servidor HTTP
├── config/                # Validação das variáveis de ambiente
├── containers/            # Composição de services, repositories e controllers
├── controllers/           # Entradas e respostas HTTP por domínio
├── routes/                # Rotas públicas, de perfil e administrativas
├── services/              # Regras de negócio
├── repository/            # Acesso à base de dados
├── db/
│   ├── schema/            # Tabelas e enums Drizzle
│   ├── index.ts           # Instância de base de dados
│   └── seed-admin.ts      # Criação do utilizador administrador
├── lib/zod/               # Schemas de validação e resposta
├── infra/mail/            # Integração de envio de email
├── plugins/               # JWT e cookies
├── shared/errors/         # Erros de aplicação
└── utils/                 # Hash de senhas, tokens e utilitários

drizzle/                   # Migrações geradas pelo Drizzle
test/unit/                 # Testes unitários com Vitest
docs/                      # Guias técnicos do projeto
postman/                   # Coleção para testes da API
```

## Pré-requisitos

- Node.js com suporte aos ficheiros TypeScript executados diretamente pelos scripts npm. A versão mínima não está definida no repositório: [CONFIRMAR: versão mínima do Node.js].
- npm.
- Docker e Docker Compose.
- PostgreSQL, caso não utilize o Docker.
- Conta ou servidor SMTP, caso pretenda testar o envio real de emails.

## Como correr localmente

### Com Docker

1. Crie o ficheiro `.env` na raiz do projeto.
2. Configure as variáveis descritas na secção seguinte.
3. Instale as dependências:

   ```bash
   npm install
   ```

4. Inicie apenas o serviço PostgreSQL do Compose:

   ```bash
   docker compose up -d db
   ```

5. Gere e aplique as migrações:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

6. Crie o utilizador administrador:

   ```bash
   npm run db:seed:admin
   ```

7. Inicie a API:

   ```bash
   npm run dev
   ```

O servidor usa `PORT` ou `3333` por padrão. A documentação Swagger é disponibilizada em `/vila-kiaxi/api-docs`.

### Sem Docker

1. Instale e inicie uma instância PostgreSQL local.
2. Instale as dependências:

   ```bash
   npm install
   ```

3. Crie o ficheiro `.env` e configure `DATABASE_URL` para a instância PostgreSQL.
4. Gere e aplique as migrações:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

5. Crie o administrador:

   ```bash
   npm run db:seed:admin
   ```

6. Inicie a API:

   ```bash
   npm run dev
   ```

Para executar um servidor MailDev local com o script disponível:

```bash
npm run dev:email
```

A porta do MailDev não está configurada pelo projeto: [CONFIRMAR: porta de interface e porta SMTP do MailDev].

## Variáveis de ambiente

Não existe `.env.example` no repositório: [CONFIRMAR: criar ficheiro `.env.example`]. Os nomes abaixo são derivados da validação em `src/config/env.ts`, do Compose e do seed.

| Nome | Descrição | Exemplo falso |
|---|---|---|
| `NODE_ENV` | Ambiente de execução: `development`, `production` ou `test`. | `development` |
| `PORT` | Porta HTTP da API. | `3333` |
| `DATABASE_URL` | URL de ligação PostgreSQL. | `postgresql://db_user:db_password_example@localhost:5432/futvila_kiaxi_example` |
| `FRONTEND_URL` | Origem permitida pelo CORS. | `http://localhost:3000` |
| `JWT_SECRET` | Chave usada para assinar os JWT. Deve ser um valor longo e privado. | `troque-por-uma-chave-longa-secreta` |
| `SMTP_SECURE` | Indica se a ligação SMTP usa TLS. | `false` |
| `SMTP_HOST` | Servidor SMTP. | `localhost` |
| `SMTP_PORT` | Porta SMTP. | `1025` |
| `SMTP_USER` | Utilizador SMTP. | `smtp-user-example` |
| `SMTP_PASSWORD` | Palavra-passe SMTP. | `smtp-password-example` |
| `MAIL_FROM` | Remetente usado nos emails. | `noreply@example.com` |
| `ADMIN_NAME` | Nome usado pelo seed do administrador. | `Administrador Exemplo` |
| `ADMIN_EMAIL` | Email usado pelo seed do administrador. | `admin@example.com` |
| `ADMIN_PASSWORD` | Palavra-passe usada pelo seed do administrador. | `troque-a-palavra-passe-de-exemplo` |
| `ADMIN_PHONE` | Telefone usado pelo seed do administrador. | `900000000` |
| `ADMIN_GENDER` | Género usado pelo seed: `MALE` ou `FEMALE`. | `MALE` |

O ficheiro `.env` atual não deve ser versionado nem usado como referência de valores reais.

Na implementação atual, o Nodemailer usa `localhost` como host e não ativa a autenticação nem o TLS configurado pelas variáveis `SMTP_HOST`, `SMTP_SECURE`, `SMTP_USER` e `SMTP_PASSWORD`: [CONFIRMAR: alinhar essas variáveis com a configuração do Nodemailer].

## Base de dados

### Migrações

O Drizzle está configurado em `drizzle.config.ts` para ler os schemas em `src/db/schema/**/*.ts` e escrever migrações em `drizzle/`.

Gerar migrações após alterar os schemas:

```bash
npm run db:generate
```

Aplicar migrações:

```bash
npm run db:migrate
```

Abrir o Drizzle Studio:

```bash
npm run db:studio
```

### Seed do administrador

O script cria um utilizador com role `ADMIN` se o email ainda não existir:

```bash
npm run db:seed:admin
```

O script exige `DATABASE_URL` e todas as variáveis `ADMIN_*` descritas acima.

## Autenticação e controlo de acesso

O login cria um access token válido por 15 minutos e um refresh token válido por sete dias. Ambos são armazenados em cookies HTTP-only. O refresh token é guardado na base de dados como hash e pode ser revogado.

Existem três roles no enum `USER`, `ADMIN` e `PLAYER`:

| Role | Permissões implementadas |
|---|---|
| `USER` | Role padrão no registo. Pode autenticar-se, consultar o próprio perfil, atualizar a própria senha e criar ou consultar o estado da sua solicitação de adesão. |
| `PLAYER` | Atribuída quando uma solicitação de adesão é aprovada. Recebe um perfil de jogador automático com posição, altura, peso e pé preferido. Pode aceder às rotas privadas que usam `authenticated`, sem um guard específico de role no código atual. |
| `ADMIN` | Pode listar solicitações pendentes, consultar detalhes e aprovar ou rejeitar uma solicitação. Pode consultar o perfil e alterar a senha nas rotas privadas comuns. |

A proteção administrativa usa dois guards em sequência: `authenticated` e `isAdmin`.

## Documentação das rotas principais

O prefixo base é configurado em `src/app.ts`. A tabela inclui os endpoints existentes.

| Método | Rota | Descrição | Role necessária |
|---|---|---|---|
| `POST` | `/auth/register` | Criar uma conta com role `USER`. | Pública |
| `POST` | `/auth/login` | Validar credenciais e criar os cookies de access/refresh token. | Pública |
| `POST` | `/auth/refresh` | Renovar o par de tokens usando o refresh token. | Refresh token válido |
| `POST` | `/auth/logout` | Revogar o refresh token e limpar os cookies. | Pública no código atual |
| `POST` | `/auth/forgot-password` | Enviar email com token de recuperação de senha. | Pública |
| `POST` | `/auth/reset-password` | Definir uma nova senha com um token válido. | Pública |
| `GET` | `/dashboard/profile/get-profile` | Consultar dados do utilizador autenticado. | Qualquer utilizador autenticado |
| `PUT` | `/dashboard/profile/password-security` | Alterar a senha do utilizador autenticado. | Qualquer utilizador autenticado |
| `POST` | `/dashboard/create-membership-request` | Criar uma solicitação de adesão. | Qualquer utilizador autenticado |
| `GET` | `/dashboard/membership-request/status` | Consultar o estado da solicitação do utilizador. | Qualquer utilizador autenticado |
| `GET` | `/admin/membership-request/all` | Listar solicitações pendentes. | `ADMIN` |
| `GET` | `/admin/membership-request/details/:id` | Consultar uma solicitação por ID. | `ADMIN` |
| `PATCH` | `/admin/membership-request/review/:id` | Aprovar ou rejeitar uma solicitação. | `ADMIN` |

## Testes e qualidade

Os testes unitários estão em `test/unit/` e usam Vitest.

Executar toda a suite:

```bash
npm test
```

Cobertura atual:

- Hash e comparação de senhas.
- Geração e hash de tokens.
- Schemas de solicitações de adesão.
- Envio de email através do Nodemailer.



## Decisões técnicas

- **Fastify:** permite plugins encapsulados, validação por schema e hooks de autorização com baixo custo operacional.
- **Drizzle ORM:** mantém os tipos das tabelas próximos do código TypeScript e gera migrações PostgreSQL rastreáveis.
- **Zod:** centraliza validação de entrada e resposta e é integrado ao Fastify para documentação OpenAPI.
- **Docker Compose:** fornece um PostgreSQL reproduzível para desenvolvimento local. Não está configurado um serviço Docker para a API.
- **Argon2 e cookies HTTP-only:** a senha é protegida por hash moderno e os tokens não ficam expostos ao JavaScript da página.

## Roadmap

Os itens abaixo não possuem rotas ou controllers implementados no estado atual do repositório:

- Marcação e calendário de jogos.
- Histórico de jogos.
- Gestão de convocatórias.
- Confirmação de participação dos jogadores.
- Estatísticas de jogos por jogador, incluindo golos e assistências.
- Sugestões de jogos.
- Chat e mensagens.
- Sistema de notificações.
- Gestão completa de perfis de jogador por API.
- Dashboard agregado de equipa e jogador.

Algumas tabelas Drizzle referentes a jogos, participantes, sugestões e mensagens já existem, mas não devem ser consideradas funcionalidades disponíveis sem rotas e regras de negócio implementadas.

## Autor

João Cláudio Nsingi Saka (Winner)  
Luanda, Angola

- GitHub: <https://github.com/winner-vencedor>


