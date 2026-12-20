# Testes com injeção de dependências e `fastify.inject()`

Este guia explica como testar este backend com Vitest e Fastify, como injetar dependências, quando usar mocks/fakes, como gerir `beforeEach` e `afterEach`, e como separar a criação da aplicação do arranque do servidor.

Os exemplos usam o fluxo de recuperação de senha existente no projeto: rota `POST /auth/forgot-password`, controller `ForgotPassword`, caso de uso `ForgotPassword`, contrato `Mailer` e contrato `PasswordResetPassword`.

---

## 1. O que significa “teste E2E” neste contexto?

E2E (end-to-end, ponta a ponta) verifica um fluxo desde a entrada HTTP até às dependências finais necessárias, por exemplo:

```text
HTTP request
  -> Fastify route/schema
  -> controller
  -> service
  -> repository
  -> PostgreSQL
  -> mail transport
  -> HTTP response
```

Nem todo o teste que usa `fastify.inject()` é automaticamente um E2E completo:

| Tipo | O que executa | Exemplo |
|---|---|---|
| Unitário | Uma unidade isolada, com dependências simuladas | Service de forgot-password com repository e mailer fake |
| Integração HTTP | Fastify, rota, validação e controller; dependências externas simuladas | `server.inject()` com controller fake |
| E2E com infraestrutura real | Fluxo da API com banco de teste e, opcionalmente, MailDev | `server.inject()` + PostgreSQL de teste + transporte de email local |

`fastify.inject()` faz uma requisição à aplicação Fastify **sem abrir uma porta TCP**. É excelente para testes HTTP e E2E da aplicação. Para testar uma integração real de rede, proxy, TLS ou deployment, é necessário também iniciar o servidor e fazer requests pela rede.

---

## 2. DI e testes

DI (Dependency Injection, injeção de dependências) significa que uma classe recebe aquilo de que precisa, em vez de criar as dependências diretamente.

O caso de uso `ForgotPassword` recebe duas dependências:

```ts
constructor(
  userResetPassword: PasswordResetPassword,
  mailer: Mailer,
)
```

Isso permite ao teste passar doubles controlados:

```ts
const repository = {
  findByEmail: vi.fn(),
  resetPasswordToken: vi.fn(),
};

const mailer = {
  send: vi.fn(),
};
```

O teste verifica o comportamento sem ligar ao PostgreSQL ou SMTP. O código de produção pode passar `ResetPassword` (implementação Drizzle) e `NodemailerMailer`; o teste passa fakes.

Uma interface TypeScript não existe em runtime. Não se “instancia a interface”; instancia-se uma implementação real ou cria-se um objeto fake com os métodos definidos pela interface.

---

## 3. Separar criação da aplicação do arranque do servidor

O teste não deve importar um módulo que chame `listen()` automaticamente. A construção da aplicação deve ser separada do processo que abre a porta.

Atualmente:

- `src/app.ts` cria e exporta uma instância global do Fastify e já monta dependências;
- `src/server.ts` importa essa instância e chama `listen()`.

O `listen()` está corretamente em `server.ts`, não em `app.ts`. Para tornar toda a aplicação mais fácil de testar com dependências substituíveis, é preferível que `app.ts` exporte uma factory `buildApp()`, que cria e devolve uma nova aplicação por chamada.

### Factory de aplicação: exemplo recomendado

Exemplo de estrutura:

```text
src/
  app.ts             # cria/configura Fastify, não abre porta
  server.ts          # chama buildApp() e listen()
test/
  integration/
  e2e/
```

Uma factory pode receber as dependências ou controllers necessários:

```ts
// src/app.ts
import fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import cookie from "./plugins/cookie.ts";
import jwt from "./plugins/jwt.ts";
import { forgotPassword } from "./routes/auth/forgot-password.ts";
import type { ForgotPassword as ForgotPasswordController } from "./controllers/auth/forgot-password.controller.ts";

type AppDependencies = {
  forgotPasswordController: Pick<ForgotPasswordController, "handle">;
};

export async function buildApp(dependencies: AppDependencies) {
  const app = fastify({ logger: false }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cookie);
  await app.register(jwt);

  app.register(forgotPassword, {
    prefix: "/auth",
    controller: dependencies.forgotPasswordController,
  });

  return app;
}
```

Este é um recorte didático: numa factory real, regista Swagger, CORS, error handler, decorators e as restantes rotas do projeto também. Passa por parâmetro as dependências que precisas de substituir nos testes; evita expor toda a infraestrutura se o teste não a usa.

O servidor de produção fica responsável apenas por iniciar e fechar a aplicação:

```ts
// src/server.ts
import { buildApp } from "./app.ts";
import { env } from "./config/env.ts";
import { NodemailerMailer } from "./infra/mail/nodemailer-mailer.ts";
import { db } from "./db/index.ts";
import { ResetPassword as ResetPasswordRepository } from "./repository/auth/reset-password.repository.ts";
import { ForgotPassword as ForgotPasswordService } from "./services/auth/forgot-password.service.ts";
import { ForgotPassword as ForgotPasswordController } from "./controllers/auth/forgot-password.controller.ts";

const mailer = new NodemailerMailer();
const repository = new ResetPasswordRepository(db);
const service = new ForgotPasswordService(repository, mailer);
const controller = new ForgotPasswordController(service);

const app = await buildApp({ forgotPasswordController: controller });

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  process.exitCode = 1;
}
```

O `server.ts` é o composition root do exemplo: escolhe implementações reais e abre a porta. O teste chama `buildApp()` com fakes e não importa `server.ts`.

> Ajusta os imports/ordem dos plugins às versões e à organização real do projeto. Se `env` for validado durante o import, os testes que importam módulos dependentes de `env` também precisam de configuração de teste válida.

---

## 4. Teste HTTP da rota com `fastify.inject()`

Para testar apenas a rota, o schema e a chamada ao controller, não precisas de construir PostgreSQL, repository, service ou Nodemailer reais.

O plugin atual `forgotPassword` recebe um controller por opção. Isto permite fornecer um mock do handler:

```ts
// test/integration/forgot-password.route.test.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";

describe("POST /auth/forgot-password", () => {
  let app: FastifyInstance;
  const handle = vi.fn();

  beforeEach(async () => {
    handle.mockReset();
    handle.mockResolvedValue({
      message: "Email de recuperação de senha enviado com sucesso",
    });

    app = await buildApp({
      forgotPasswordController: { handle },
    });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it("valida o email e chama o controller", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/forgot-password",
      payload: { email: "utilizador@example.com" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      message: "Email de recuperação de senha enviado com sucesso",
    });
    expect(handle).toHaveBeenCalledTimes(1);
    expect(handle).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { email: "utilizador@example.com" },
      }),
      expect.anything(),
    );
  });

  it("rejeita email inválido sem chamar o controller", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/forgot-password",
      payload: { email: "nao-e-email" },
    });

    expect(response.statusCode).toBe(400);
    expect(handle).not.toHaveBeenCalled();
  });
});
```

### Importante: contrato do handler

O controller atual envia a resposta por `reply` e devolve `void`:

```ts
handle(request, reply) {
  // ...
  return reply.status(200).send({ message: "..." });
}
```

Nesse caso, configura o mock para **usar o reply recebido** ou testa uma rota/controller real com service mockado. O mock simplificado acima só serve se o tipo de handler e o contrato real da aplicação forem ajustados para esse retorno. Não uses `mockResolvedValue` com um formato de retorno incompatível com o controller sem adaptar o tipo.

Versão de mock mais realista para handler Fastify:

```ts
const handle = vi.fn(async (_request, reply) => {
  return reply.code(200).send({
    message: "Email de recuperação de senha enviado com sucesso",
  });
});
```

Se o TypeScript precisar de contexto para os tipos do request/reply, tipa o mock como `RouteHandler` apropriado ou, melhor, cria uma pequena implementação fake com o tipo esperado pelo plugin.

O propósito desse teste é cobrir HTTP/schema/ligação de rota. O teste não prova que o controller real chamou o service, porque esse controller foi substituído.

### Exemplo aplicado: listar candidaturas sem PostgreSQL

Para testar `GET /admin/membership-request/all` sem aceder à base de dados, cria uma instância Fastify apenas para o teste, regista o plugin da rota e fornece um controller fake. Não importes `src/server.ts`, que chama `listen()`, nem uses o controller de produção ligado ao repository Drizzle.

```ts
// test/2e2/membership-request/getAll-membership-request.test.ts
import fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { GetAllMembershipRequestController } from "../../../src/controllers/dashboard/membership-request/getAllMembership-request.controller.ts";
import { getAllMembershipRequest } from "../../../src/routes/admin/membership-request/getAll-membership-request.ts";

const pendingRequests = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    status: "PENDING" as const,
    requestedAt: new Date("2026-01-15T10:00:00.000Z"),
    reviewedAt: null,
    name: "Amina",
    email: "amina@example.com",
    phone: "+244900000000",
    position: "FORWARD" as const,
    height: 175,
    weight: 68,
    preferredFoot: "RIGHT" as const,
  },
];

describe("GET /admin/membership-request/all", () => {
  let app: ReturnType<typeof createTestApp>;
  let controllerCalls: number;
  let resultToReturn: typeof pendingRequests;

  function createTestApp(
    controller: Pick<
      GetAllMembershipRequestController,
      "getAllMembershipRequest"
    >,
  ) {
    const app = fastify({ logger: false }).withTypeProvider<ZodTypeProvider>();
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
    // Estes guards falsos isolam o teste da rota; não testam autenticação.
    app.decorate("authenticated", async () => {});
    app.decorate("isAdmin", async () => {});

    app.register(getAllMembershipRequest, { controller });
    return app;
  }

  beforeEach(async () => {
    controllerCalls = 0;
    resultToReturn = pendingRequests;

    const controller: Pick<
      GetAllMembershipRequestController,
      "getAllMembershipRequest"
    > = {
      getAllMembershipRequest: async (_request, reply) => {
        controllerCalls += 1;
        return reply.code(200).send(resultToReturn);
      },
    };

    app = createTestApp(controller);
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it("devolve as candidaturas pendentes sem consultar a base de dados", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/admin/membership-request/all",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject([
      {
        id: pendingRequests[0].id,
        status: "PENDING",
        name: "Amina",
      },
    ]);
    expect(controllerCalls).toBe(1);
  });

  it("devolve um array vazio quando não existem candidaturas pendentes", async () => {
    resultToReturn = [];

    const response = await app.inject({
      method: "GET",
      url: "/admin/membership-request/all",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });
});
```

O controller fake devolve dados em memória. Como o teste não cria nem chama o repository Drizzle, não precisa de PostgreSQL, migrations ou seeds. O `serializerCompiler` continua ativo, por isso a resposta também é verificada contra o schema Zod da rota.

Os guards acima são substitutos que deixam a requisição passar. Este teste verifica a rota, o schema e a resposta, **mas não** verifica autenticação nem autorização. Testa `401`/`403` separadamente com os guards reais (por exemplo, usando um JWT de teste); não uses guards falsos para afirmar que o acesso de admin está protegido.

Para também cobrir o controller e service reais sem PostgreSQL, injeta um repository fake no service e passa o controller real à rota. A fronteira que não deve ser real nesse teste é a implementação Drizzle. Reserva um teste separado com PostgreSQL de teste para verificar a consulta SQL e a integração do repository.

---

## 5. Testar controller + rota, mockando o caso de uso

Para cobrir também o controller, instancia o controller real e injeta um fake do caso de uso. A aplicação chama a rota real e o controller real, mas não toca no banco nem envia email.

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { ForgotPassword as ForgotPasswordController } from "../../src/controllers/auth/forgot-password.controller.ts";
import type { ForgotPasswordInterface } from "../../src/services/auth/interface/forgotPassword.interface.ts";

describe("forgot password HTTP flow", () => {
  let app: FastifyInstance;
  let execute: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    execute = vi.fn<ForgotPasswordInterface["execute"]>()
      .mockResolvedValue(undefined);

    const useCase: ForgotPasswordInterface = { execute };
    const controller = new ForgotPasswordController(useCase);

    app = await buildApp({ forgotPasswordController: controller });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it("retorna sucesso e encaminha o email ao caso de uso", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/forgot-password",
      payload: { email: "utilizador@example.com" },
    });

    expect(response.statusCode).toBe(200);
    expect(execute).toHaveBeenCalledWith("utilizador@example.com");
  });
});
```

O `vi.fn<T>()` permite tipar o mock pela assinatura do método. A sintaxe exata dos genéricos pode variar conforme o Vitest instalado; se o tipo do overload não aceitar o exemplo, declara o objeto como `ForgotPasswordInterface` e usa uma função fake tipada:

```ts
const execute = vi.fn(async (_email: string): Promise<void> => {});
const useCase: ForgotPasswordInterface = { execute };
```

O contrato atual `ForgotPasswordInterface` está em `src/services/auth/interface/forgotPassword.interface.ts`.

---

## 6. Teste unitário do service com fakes

Um teste unitário do service verifica regras do caso de uso e não cria Fastify:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPassword } from "../../src/services/auth/forgot-password.service.ts";
import type { Mailer } from "../../src/services/auth/interface/mailer.interface.ts";
import type { PasswordResetPassword } from "../../src/services/auth/interface/reset-password.interface.ts";

describe("ForgotPassword service", () => {
  let repository: PasswordResetPassword;
  let mailer: Mailer;

  beforeEach(() => {
    repository = {
      findByEmail: vi.fn().mockResolvedValue({
        id: "user-id",
        email: "utilizador@example.com",
      }),
      resetPasswordToken: vi.fn().mockResolvedValue(undefined),
    };

    mailer = {
      send: vi.fn().mockResolvedValue(undefined),
    };
  });

  it("guarda token hash e envia a mensagem ao email encontrado", async () => {
    const service = new ForgotPassword(repository, mailer);

    await service.execute("utilizador@example.com");

    expect(repository.findByEmail).toHaveBeenCalledWith(
      "utilizador@example.com",
    );
    expect(repository.resetPasswordToken).toHaveBeenCalledTimes(1);
    expect(repository.resetPasswordToken).toHaveBeenCalledWith(
      "user-id",
      expect.stringMatching(/^[a-f0-9]{64}$/),
      expect.any(Date),
    );
    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "utilizador@example.com",
        subject: "Reset your password",
      }),
    );
  });

  it("não envia email se não encontrar usuário", async () => {
    vi.mocked(repository.findByEmail).mockResolvedValueOnce(null);
    const service = new ForgotPassword(repository, mailer);

    await expect(service.execute("ausente@example.com")).rejects.toThrow();

    expect(mailer.send).not.toHaveBeenCalled();
    expect(repository.resetPasswordToken).not.toHaveBeenCalled();
  });
});
```

Este teste usa os contratos para construir dependências falsas. O service atual lê `env.FRONTEND_URL` e importa o template; isso pode exigir configuração de ambiente ao importar o módulo. Melhorias arquiteturais para testes mais isolados:

- passar `frontendUrl` ao construtor;
- manter o template como função pura fora de infraestrutura;
- opcionalmente injetar um gerador de token/relógio se testes precisarem de valores determinísticos.

Não é necessário mockar tudo. Se uma função pura é rápida e determinística, usa a função real e testa o resultado.

---

## 7. Como escolher entre mock, fake e implementação real

### Mock (`vi.fn`)

Uma função controlável que permite verificar chamadas e programar resultados:

```ts
const send = vi.fn().mockResolvedValue(undefined);
send.mockRejectedValueOnce(new Error("SMTP indisponível"));
```

Usa quando precisas verificar que uma colaboração aconteceu com os argumentos corretos ou simular falhas.

### Fake

Uma implementação simples funcional, normalmente em memória:

```ts
const sentMessages: MailMessage[] = [];

const mailerFake: Mailer = {
  async send(message) {
    sentMessages.push(message);
  },
};
```

Fakes são úteis quando queres verificar o resultado observável sem acoplar o teste à quantidade de chamadas internas.

### Stub

Uma dependência que devolve respostas pré-definidas. Pode ser implementada com `vi.fn().mockResolvedValue(...)`.

### Spy

Observa chamadas de uma implementação real:

```ts
const spy = vi.spyOn(object, "method");
```

Restaura com `vi.restoreAllMocks()` no `afterEach` para não contaminar outros testes.

### Implementação real

Usa PostgreSQL de teste quando queres verificar SQL, migrations, constraints, joins e comportamento do repository. Usa MailDev quando queres verificar integração SMTP local sem enviar para uma caixa externa.

Não chames “E2E real” a um teste que substituiu banco, SMTP, service e controller com mocks. Esse pode ser um excelente teste de integração HTTP, mas não percorre o fluxo todo.

---

## 8. `beforeEach`, `afterEach`, `beforeAll` e `afterAll`

### `beforeEach`

Executa antes de cada teste do grupo. Usa-o para criar estado novo e limpar mocks:

```ts
beforeEach(async () => {
  send.mockReset();
  app = await buildApp(dependencies);
  await app.ready();
});
```

Vantagens: cada teste começa isolado e um teste não altera o servidor usado pelo próximo.

### `afterEach`

Executa depois de cada teste. Fecha recursos e restaura spies:

```ts
afterEach(async () => {
  await app.close();
  vi.restoreAllMocks();
});
```

`app.close()` é importante para não deixar pools, timers ou recursos do Fastify abertos.

### `beforeAll` e `afterAll`

Executam uma vez por grupo. Usa-os para recursos caros que podem ser partilhados com segurança, como preparar um servidor de banco de teste. O estado de cada teste ainda deve ser limpo entre casos.

```ts
beforeAll(async () => {
  await startTestDatabase();
});

afterAll(async () => {
  await stopTestDatabase();
});
```

Se partilhares a mesma instância Fastify, garante que testes não registam rotas ou alteram estado partilhado e fecha a aplicação no `afterAll`. Para evitar interferência, normalmente é mais simples criar e fechar uma instância por teste.

### Diferença entre limpar mocks

- `vi.clearAllMocks()`: limpa histórico de chamadas, mas mantém implementações configuradas.
- `vi.resetAllMocks()`: limpa histórico e remove implementações configuradas.
- `vi.restoreAllMocks()`: restaura implementações originais de spies.

Escolhe de acordo com o comportamento desejado. `mockReset()` no mock individual é explícito e frequentemente mais fácil de entender.

---

## 9. `fastify.inject()` passo a passo

```ts
const response = await app.inject({
  method: "POST",
  url: "/auth/forgot-password",
  headers: {
    "content-type": "application/json",
  },
  payload: {
    email: "utilizador@example.com",
  },
});
```

O Fastify serializa o `payload`, percorre o ciclo HTTP interno e devolve um objeto de resposta:

```ts
response.statusCode; // status HTTP
response.headers;    // headers
response.body;       // body como string
response.json();     // parse JSON
```

Usa `payload` para body JSON. `inject()` não exige `JSON.stringify` para objetos.

Para cookies:

```ts
const response = await app.inject({
  method: "POST",
  url: "/auth/login",
  payload: {
    email: "utilizador@example.com",
    password: "Senha@123",
    password_remember: false,
  },
});

expect(response.headers["set-cookie"]).toBeDefined();
```

Para testar uma rota autenticada com header Bearer:

```ts
const response = await app.inject({
  method: "GET",
  url: "/private",
  headers: {
    authorization: `Bearer ${accessToken}`,
  },
});
```

Se a autenticação for configurada para ler o cookie `access_token`, envia o cookie:

```ts
headers: {
  cookie: `access_token=${accessToken}`,
}
```

O mecanismo usado no teste deve coincidir com a configuração efetiva do plugin JWT. Não assumes que o `@fastify/jwt` lê automaticamente um cookie só porque o login o define.

---

## 10. Teste E2E com PostgreSQL de teste

Para testar a API com a base real:

1. cria uma base de dados exclusiva de teste;
2. configura `DATABASE_URL` para essa base, sem apontar para desenvolvimento/produção;
3. aplica migrations;
4. cria a aplicação com repository Drizzle real e mailer fake;
5. limpa os dados entre testes ou usa transações isoladas;
6. fecha Fastify e conexões no final.

O mailer pode ser um fake para o E2E de API:

```ts
const sentMessages: MailMessage[] = [];
const mailer: Mailer = {
  async send(message) {
    sentMessages.push(message);
  },
};
```

Então o teste verifica resposta e efeito observável:

```ts
const response = await app.inject({
  method: "POST",
  url: "/auth/forgot-password",
  payload: { email: existingUser.email },
});

expect(response.statusCode).toBe(200);
expect(sentMessages).toHaveLength(1);
expect(sentMessages[0].to).toBe(existingUser.email);
```

Para verificar que um token foi gravado, consulta a tabela de tokens através do repository/test helper. A base deve conter apenas dados artificiais.

### Isolamento do banco de teste

Opções comuns:

- truncar tabelas de teste antes/depois de cada caso, respeitando foreign keys;
- criar schema/database por suite;
- executar cada caso numa transação com rollback, se a arquitetura permitir que todas as queries usem o mesmo `tx`;
- usar containers de teste num pipeline CI.

Não executes `reset`, `TRUNCATE ... CASCADE` ou migrations contra uma URL sem verificar explicitamente que ela é a base de teste. Um erro de configuração pode apagar dados importantes.

---

## 11. Teste de email

### Unitário do adaptador Nodemailer

O teste existente em `test/unit/nodemailer.test.ts` mocka o módulo `nodemailer`, verifica os argumentos de `sendMail` e simula rejeição. Esse é um teste unitário do adaptador, não um envio E2E SMTP.

O mock pode ser estruturado com `vi.hoisted()` quando precisa ser acessado dentro de `vi.mock()`:

```ts
const { sendMail } = vi.hoisted(() => ({
  sendMail: vi.fn(),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: () => ({ sendMail }),
  },
}));
```

Não use endereço real nem envie email externo num teste unitário.

### Integração com MailDev

MailDev captura emails localmente. Um teste que faz a aplicação enviar por SMTP para MailDev verifica integração do adaptador com o servidor SMTP local. É mais próximo de uma integração real, mas depende de processo/serviço MailDev e precisa de configuração/limpeza próprias.

Não é necessário usar MailDev em todos os testes; um fake `Mailer` é mais rápido para os testes de service e HTTP.

---

## 12. Testar erros e falhas

O service atual lança `NotFoundError` quando o email não é encontrado. O handler de erros global do `app.ts` transforma `AppError` no respetivo status code.

Teste o comportamento na fronteira HTTP:

```ts
const response = await app.inject({
  method: "POST",
  url: "/auth/forgot-password",
  payload: { email: "ausente@example.com" },
});

expect(response.statusCode).toBe(404);
```

Confirma que a rota tem schema de resposta `404` correspondente ao corpo que o handler realmente envia. O schema OpenAPI/serializer e o error handler precisam concordar.

Falha de mailer:

```ts
send.mockRejectedValueOnce(new Error("SMTP indisponível"));

await expect(service.execute(email)).rejects.toThrow();
```

Decide explicitamente a semântica quando a mensagem não pode ser enviada depois de o token já ter sido gravado. Alternativas incluem remover/revogar o token numa compensação ou manter o token e permitir nova solicitação. Não engulas o erro e não devolvas sucesso acidental.

---

## 13. Organização sugerida de testes

```text
test/
  unit/
    services/
      forgot-password.service.test.ts
    infra/
      nodemailer-mailer.test.ts
    utils/
      hash-token.test.ts
      password.test.ts
  integration/
    routes/
      forgot-password.route.test.ts
    repositories/
      reset-password.repository.test.ts
  e2e/
    auth/
      forgot-password.e2e.test.ts
  helpers/
    build-test-app.ts
    test-database.ts
```

Organiza pelo tamanho/necessidade real do projeto; não precisas criar diretórios vazios. O mais importante é o nome deixar claro o que está substituído e o que é real.

---

## 14. Executar os testes

O `package.json` tem:

```json
"test": "vitest run"
```

Comandos no PowerShell:

```powershell
npm test
npm test -- test/unit/nodemailer.test.ts
npx.cmd vitest run test/integration/routes/forgot-password.route.test.ts
```

`npm test -- <caminho>` executa o script e passa o caminho ao Vitest. No Windows, se a política do PowerShell bloquear `npx.ps1`, `npx.cmd` pode invocar o shim `.cmd`.

Vitest suporta:

- `beforeEach` / `afterEach`: por teste;
- `beforeAll` / `afterAll`: por suite;
- `describe` / `it` (`test`): organização dos casos;
- `vi.fn`: mocks;
- `vi.spyOn`: spies;
- `vi.mock`: mock de módulo;
- `expect`: assertions.

Usa os comandos disponíveis no projeto antes de adicionar dependências. Para cobertura, configura o provider de coverage compatível com a versão Vitest instalada.

---

## 15. Erros comuns

### Importar `server.ts` no teste

`server.ts` chama `listen()`. Importá-lo pode abrir uma porta durante a suite, causar conflito e deixar processos ativos. Testa `buildApp()` de `app.ts`, não o processo de produção.

### Compartilhar a aplicação sem limpar

Uma instância reutilizada pode manter cookies/plugins/estado entre os testes. Cria-a em `beforeEach` e fecha-a em `afterEach`, ou partilha apenas se estiver imutável e houver limpeza adequada.

### Mock sem await

```ts
const result = service.execute(email); // Promise, ainda não concluiu
expect(result).toBeDefined();
```

Correto:

```ts
await expect(service.execute(email)).resolves.toBeUndefined();
```

### Chamar `it()` dentro de outro `it()`

Todos os testes têm de ser declarados durante a coleta, diretamente em `describe` ou no topo do ficheiro. Nunca declares um teste dentro da execução de outro teste.

### Mockar demais

Se mocks substituem rota, controller, service e repository, o teste não percorre quase nenhum comportamento real. Escolhe uma fronteira:

- service real + dependências fake;
- route/controller reais + caso de uso fake;
- fluxo real + banco de teste.

### Usar banco de produção ou desenvolvimento

Não corras migrations, truncates ou seeds de teste sem validar a URL. Mantém credenciais e base de dados de teste separadas.

### `afterEach` vazio ou recursos abertos

Fecha `app`, pool, timers e mocks/spies quando os testes os criam. Recursos não fechados podem impedir o Vitest de terminar.

---

## 16. Caminho recomendado para este backend

1. Extrai `buildApp()` de `app.ts` para construir Fastify sem executar `listen()`.
2. Mantém `server.ts` como único ponto que abre a porta.
3. Regista `forgotPassword` com um controller injetado, como já está desenhado na rota atual.
4. Testa o controller/rota com `fastify.inject()` e service fake.
5. Testa `ForgotPassword` unitariamente com `Mailer` e repository fake.
6. Testa repositories com PostgreSQL de teste e migrations reais.
7. Cria um E2E que combine a app, PostgreSQL isolado e mailer fake ou MailDev.
8. Aplica o mesmo padrão de composição às restantes rotas à medida que são refatoradas.

Assim, os testes ficam rápidos na unidade, informativos na integração e abrangentes no E2E, sem precisar iniciar um servidor HTTP real para cada caso.

---

## Referências

- [Fastify — Testing](https://fastify.dev/docs/latest/Guides/Testing/)
- [Fastify — `inject()`](https://fastify.dev/docs/latest/Reference/Server/#inject)
- [Vitest — API](https://vitest.dev/api/)
- [Vitest — Mock functions](https://vitest.dev/guide/mocking.html)
- [Vitest — Setup and teardown](https://vitest.dev/api/#setup-and-teardown)
- [Drizzle ORM — Transactions](https://orm.drizzle.team/docs/transactions)
