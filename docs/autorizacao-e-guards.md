# Autorização e guards no backend

Este documento explica autenticação e autorização no backend FutVila-Kiaxi, como proteger rotas Fastify com hooks/guards, como usar os decorators existentes e quais cuidados aplicar em produção.

Os exemplos refletem a estrutura atual do projeto:

- Fastify para HTTP;
- `@fastify/jwt` para validar JWT;
- `@fastify/cookie` para cookies;
- roles `USER`, `ADMIN` e `PLAYER`;
- decorators `authenticated` e `isAdmin` declarados em `src/app.ts`;
- augmentação de tipos em `src/@types/jwt.d.ts`.

> Importante: atualmente os decorators são definidos em `app.ts`, mas não há rotas usando-os como `preHandler`. Definir um guard não protege uma rota automaticamente: é necessário associá-lo à rota ou a um grupo de rotas.

---

## 1. Autenticação e autorização são coisas diferentes

### Autenticação

Responde à pergunta:

> Quem está a fazer este pedido?

No projeto, o cliente envia um access token JWT. O Fastify valida a assinatura e a validade do token, e o `@fastify/jwt` coloca os dados do payload em `request.user`.

### Autorização

Responde à pergunta:

> O que este utilizador autenticado pode fazer?

Depois de autenticar o pedido, a aplicação verifica regras como:

- apenas `ADMIN` pode gerir utilizadores;
- `USER` pode consultar os próprios dados;
- `PLAYER` pode executar operações específicas do domínio;
- um utilizador só pode alterar um recurso que lhe pertence.

Uma rota privada normalmente precisa das duas etapas:

```text
Pedido
  -> validar identidade (autenticação)
  -> validar role/permissão/propriedade (autorização)
  -> executar o handler
```

Uma pessoa sem token válido deve receber `401 Unauthorized`. Uma pessoa autenticada, mas sem permissão, deve receber `403 Forbidden`.

---

## 2. Roles atuais

O schema de usuário declara estas roles:

```ts
type UserRole = "USER" | "ADMIN" | "PLAYER";
```

As roles aparecem no enum do banco e também no tipo do JWT em `src/@types/jwt.d.ts`. Mantém esses tipos sincronizados com o enum/schema para não permitir que o código aceite uma role que a aplicação ou a base de dados não reconhece.

Roles são uma forma simples de autorização baseada em papel (RBAC). Para regras mais específicas, como “pode editar apenas o seu próprio perfil”, é necessária uma verificação de propriedade, além da role.

---

## 3. O que o projeto já faz

### O JWT é criado no login

O serviço de login chama `createAccessToken`, e o controller coloca o access token num cookie `access_token` com `httpOnly`. Também coloca o refresh token num cookie separado.

O access token deve ser usado para autenticar pedidos às rotas privadas. O refresh token serve para obter novos tokens; não deve ser aceite como credencial geral para aceder a recursos.

### Existe um guard de autenticação

Em `src/app.ts`, o decorator `authenticated` chama:

```ts
await request.jwtVerify();
```

Se a verificação falhar, responde com `401`.

### Existe um guard de administrador

O decorator `isAdmin` verifica:

```ts
request.user.role === "ADMIN"
```

Se o papel não for `ADMIN`, responde com `403`.

### Ainda falta aplicar os guards às rotas

A declaração no `app.ts` não protege todas as rotas automaticamente. Uma rota tem de referenciar os guards nas opções, por exemplo através de `preHandler`.

---

## 4. Cookies JWT: configuração necessária

O login atual envia o access token num cookie chamado `access_token`. No entanto, o plugin `@fastify/jwt` em `src/plugins/jwt.ts` está configurado apenas com `secret`. Por padrão, `request.jwtVerify()` procura o JWT no header `Authorization` como Bearer token; não se deve presumir que ele lerá automaticamente o cookie `access_token`.

Se a aplicação pretende autenticar usando o cookie, configura o JWT para o ler explicitamente. O plugin de cookies deve ser registado antes do plugin JWT:

```ts
// src/plugins/jwt.ts
import fp from "fastify-plugin";
import fastifyJwt from "@fastify/jwt";
import { env } from "../config/env.ts";

export default fp(async (server) => {
  await server.register(fastifyJwt, {
    secret: env.JWT_SECRET,
    cookie: {
      cookieName: "access_token",
      signed: false,
    },
  });
});
```

No `app.ts`, regista primeiro o plugin de cookies e depois o plugin JWT:

```ts
server.register(cookie);
server.register(jwt);
```

Confirma a opção `cookie` com a versão instalada de `@fastify/jwt` ao atualizar a dependência. Outra opção é não usar JWT em cookies e enviar o access token no header:

```http
Authorization: Bearer <access-token>
```

Escolhe um mecanismo e configura cliente e servidor de forma consistente. Não aceites credenciais de formas inesperadas sem uma razão clara.

---

## 5. Como funcionam os decorators do Fastify

`server.decorate(...)` adiciona uma propriedade ou função reutilizável à instância Fastify. No projeto, `authenticated` e `isAdmin` são funções que podem ser usadas como hooks de rota.

Um decorator, por si só, não executa em cada pedido. É preciso passá-lo como `preHandler` (ou usá-lo num hook de plugin).

### Guard de autenticação

Uma versão do guard que pode ser usada como `preHandler`:

```ts
server.decorate(
  "authenticated",
  async function (request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      await request.jwtVerify();
    } catch {
      reply.code(401).send({ message: "Token ausente, inválido ou expirado" });
      return;
    }
  },
);
```

Se a validação tiver sucesso, `request.user` fica disponível. Se falhar, o guard envia a resposta e termina sem permitir que o handler protegido seja executado.

### Guard para administrador

Este guard pressupõe que `authenticated` foi executado antes:

```ts
server.decorate(
  "isAdmin",
  async function (request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (request.user.role !== "ADMIN") {
      reply.code(403).send({ message: "Acesso negado" });
      return;
    }
  },
);
```

Não uses `isAdmin` sozinho numa rota: sem autenticação anterior, `request.user` pode não existir.

---

## 6. Tipagem dos decorators

O ficheiro `src/@types/jwt.d.ts` estende os tipos de `FastifyInstance` para que o TypeScript reconheça os decorators, e estende `FastifyJWT` para definir o payload e `request.user`.

Uma tipagem alinhada com os guards acima pode ser:

```ts
import type { FastifyRequest, FastifyReply } from "fastify";

type UserRole = "USER" | "ADMIN" | "PLAYER";
type AuthGuard = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void>;

declare module "fastify" {
  interface FastifyInstance {
    authenticated: AuthGuard;
    isAdmin: AuthGuard;
    requireRoles: (...roles: UserRole[]) => AuthGuard;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      sub: string;
      email: string;
      role: UserRole;
    };
    user: {
      sub: string;
      email: string;
      role: UserRole;
    };
  }
}
```

Se `checkPermition` não está implementado ou não é usado, remove a declaração temporariamente. Uma assinatura de tipo não cria o decorator em runtime.

Em projetos maiores, é melhor exportar `UserRole` de um módulo comum e reutilizá-lo, em vez de duplicar a união de strings em vários ficheiros.

---

## 7. Aplicar guard numa rota

Uma rota privada para qualquer usuário autenticado:

```ts
server.get(
  "/profile",
  {
    preHandler: server.authenticated,
  },
  async (request, reply) => {
    return reply.send({
      userId: request.user.sub,
      email: request.user.email,
      role: request.user.role,
    });
  },
);
```

Uma rota exclusiva para administradores:

```ts
server.delete(
  "/users/:id",
  {
    preHandler: [server.authenticated, server.isAdmin],
  },
  async (request, reply) => {
    // O handler só é executado depois dos dois guards.
    return reply.code(204).send();
  },
);
```

A ordem importa: primeiro autentica, depois verifica a autorização. O segundo hook pode então confiar que o JWT foi validado e que `request.user` foi preenchido.

Rotas públicas, como login, cadastro e forgot-password, normalmente não devem receber `authenticated`.

---

## 8. Guard genérico por roles

Se houver várias combinações de roles, um decorator que cria um guard evita duplicação:

```ts
server.decorate(
  "requireRoles",
  (...allowedRoles: UserRole[]) =>
    async function (
      request: FastifyRequest,
      reply: FastifyReply,
    ): Promise<void> {
      if (!allowedRoles.includes(request.user.role)) {
        reply.code(403).send({ message: "Acesso negado" });
      }
    },
);
```

Uso:

```ts
server.get(
  "/admin/reports",
  {
    preHandler: [
      server.authenticated,
      server.requireRoles("ADMIN"),
    ],
  },
  reportController.list,
);
```

Para permitir mais de uma role:

```ts
preHandler: [
  server.authenticated,
  server.requireRoles("ADMIN", "PLAYER"),
]
```

O guard genérico deve apenas verificar a role. A autenticação continua sendo um passo separado e obrigatório.

---

## 9. Proteger um grupo de rotas

Quando todas as rotas de um plugin exigem autenticação, usa um hook no escopo do plugin em vez de repetir o `preHandler` em cada rota:

```ts
import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";

const privateRoutes: FastifyPluginAsync = async (server) => {
  server.addHook("preHandler", server.authenticated);

  server.get("/profile", async (request, reply) => {
    return reply.send({ userId: request.user.sub });
  });

  server.get(
    "/admin/reports",
    { preHandler: server.requireRoles("ADMIN") },
    async (_request, reply) => reply.send({ reports: [] }),
  );
};

export default fp(privateRoutes);
```

Confirma o encapsulamento do Fastify ao organizar plugins. `fastify-plugin` pode remover o encapsulamento normal do plugin; usa-o deliberadamente. Evita instalar um hook global que também proteja endpoints públicos, como login e recuperação de senha.

---

## 10. Autorização por propriedade do recurso

Uma role não é suficiente para regras como:

> Um usuário pode editar o próprio perfil, mas não o perfil de outra pessoa.

O service deve confirmar a relação entre o utilizador autenticado e o recurso solicitado. Por exemplo:

```ts
async updateProfile(
  authenticatedUserId: string,
  profileId: string,
  input: UpdateProfileInput,
) {
  const profile = await this.profiles.findById(profileId);

  if (!profile) {
    throw new NotFoundError("Perfil");
  }

  if (
    profile.userId !== authenticatedUserId &&
    !await this.permissions.isAdmin(authenticatedUserId)
  ) {
    throw new ForbiddenError("Não podes alterar este perfil");
  }

  return this.profiles.update(profileId, input);
}
```

Usa o `sub` do JWT validado como identidade, não um `userId` enviado livremente no body para decidir quem está a fazer o pedido. O ID do recurso pode vir da rota, mas a autorização deve comparar o proprietário do recurso com a identidade autenticada.

---

## 11. Respostas HTTP

Usa códigos consistentes:

| Código | Quando usar |
|---|---|
| `401 Unauthorized` | Token ausente, malformado, inválido ou expirado. |
| `403 Forbidden` | Token válido, mas o usuário não tem a role/permissão necessária. |
| `404 Not Found` | Recurso não existe. Pode ser preferível a `403` quando revelar a existência do recurso for indesejável. |

O handler global de erros em `app.ts` já converte `AppError` para a respetiva resposta. Para regras de negócio, lança erros tipados, como `UnauthorizedError` ou `ForbiddenError`, em vez de construir respostas HTTP dentro do service. Os guards Fastify podem responder diretamente, pois pertencem à camada HTTP.

---

## 12. Cookies, CSRF e CORS

O projeto coloca tokens em cookies. Cookies `httpOnly` reduzem a possibilidade de scripts no browser lerem o token, mas **não impedem CSRF**: o browser pode enviar cookies automaticamente numa requisição induzida por outro site.

Boas práticas para autenticação por cookie:

- usar `secure: true` em produção, exigindo HTTPS;
- manter `httpOnly: true` para tokens;
- escolher `sameSite` de acordo com o fluxo real do frontend;
- proteger operações que alteram estado contra CSRF, por exemplo com token CSRF e validação de origem;
- configurar CORS com origens permitidas explícitas e `credentials: true` apenas quando necessário;
- não tratar CORS como proteção CSRF: CORS controla leitura de respostas pelo browser, não substitui proteção contra envio de pedidos.

O login atual usa `sameSite: "lax"` e ativa `secure` em produção. Verifica se essa política é adequada ao domínio e ao modo como o frontend envia pedidos.

---

## 13. Boas práticas

1. **Negar por padrão.** Uma rota é pública apenas quando isso é intencional; as restantes devem ter guards explícitos.
2. **Separar autenticação de autorização.** Primeiro valida o JWT, depois verifica roles, permissões e propriedade.
3. **Usar o princípio do menor privilégio.** Concede apenas as permissões necessárias.
4. **Não confiar no body para identidade ou role.** Esses dados vêm do token validado ou do banco.
5. **Não confiar apenas na interface do frontend.** A autorização tem de ser executada no backend para cada operação.
6. **Validar autorização a cada pedido.** Não confies num papel enviado pelo cliente nem num token sem assinatura válida.
7. **Manter access e refresh tokens separados.** O refresh token é usado apenas no endpoint de renovação.
8. **Evitar roles dispersas como strings mágicas.** Centraliza os tipos/constantes e mantém-nos alinhados com o schema.
9. **Proteger operações de escrita e leitura sensível.** Uma API pode vazar dados mesmo sem permitir alterações.
10. **Evitar respostas diferentes que revelem dados sensíveis.** Avalia cuidadosamente se `403` ou `404` expõe a existência de recursos/contas.
11. **Registar eventos relevantes sem guardar tokens.** Nunca escrevas JWTs, cookies ou segredos nos logs.
12. **Manter guards pequenos.** Regras de negócio complexas e autorização de recursos pertencem ao service/política do domínio, não a um handler genérico.

---

## 14. Testes recomendados

Testa os guards e as rotas com `server.inject()` do Fastify; não é necessário abrir uma porta HTTP real.

Casos mínimos para uma rota que exige autenticação:

- sem token: `401`;
- token malformado: `401`;
- token expirado: `401`;
- token válido: o handler é executado.

Casos mínimos para uma rota de administrador:

- sem token: `401`;
- token válido de `USER`: `403`;
- token válido de `PLAYER`: `403`, salvo se a regra também permitir essa role;
- token válido de `ADMIN`: sucesso.

Também testa autorização por propriedade:

- dono do recurso: permitido;
- outro usuário: negado;
- administrador, se autorizado pela regra: permitido.

Usa tokens de teste assinados com uma chave exclusiva de teste. Não uses tokens ou segredos reais nos testes.

---

## 15. Checklist para proteger uma rota

- [ ] A rota é realmente pública? Se não, adiciona `authenticated`.
- [ ] A role é suficiente ou também é preciso verificar propriedade/permissões?
- [ ] O token é lido da fonte configurada (cookie ou `Authorization`)?
- [ ] O access token, e não o refresh token, é usado para autenticação normal?
- [ ] O comportamento de `401`, `403` e `404` está definido?
- [ ] Os schemas de resposta documentam os estados esperados?
- [ ] Há testes de acesso permitido e negado?
- [ ] Cookies e operações de escrita têm as proteções CSRF adequadas?

