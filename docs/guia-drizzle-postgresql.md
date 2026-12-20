# Guia detalhado de Drizzle ORM com PostgreSQL

Este guia apresenta o Drizzle ORM e Drizzle Kit com exemplos para PostgreSQL, desde a definição do schema até operações, relações, transações, migrations e seed.

## Escopo e versões do projeto

Este backend usa:

- `drizzle-orm` `^0.45.2`;
- `drizzle-kit` `^0.31.10`;
- PostgreSQL;
- driver `pg` com `drizzle-orm/node-postgres`;
- schemas em `src/db/schema/`;
- migrations geradas em `drizzle/`.

Drizzle tem APIs e tipos diferentes para PostgreSQL, MySQL e SQLite. Os exemplos de SQL e tipos deste documento são para PostgreSQL. Algumas funcionalidades podem depender do driver e da versão instalada.

`drizzle-seed` não está atualmente listado nas dependências do projeto. Este guia mostra primeiro seed manual com a dependência `@faker-js/faker`, que o projeto já possui, e explica `drizzle-seed` como opção separada.

---

## 1. O que é Drizzle?

Drizzle é uma biblioteca TypeScript para trabalhar com bancos relacionais. O schema é definido em TypeScript e serve para:

- descrever tabelas, colunas, constraints, índices e relações;
- inferir os tipos de leitura e inserção;
- construir queries SQL tipadas;
- manter consultas próximas da sintaxe SQL;
- gerar migrations a partir das diferenças entre schema e migrations existentes, usando Drizzle Kit.

Drizzle não esconde o SQL: os métodos do query builder representam operações SQL. Conhecimentos de SQL continuam importantes para escolher joins, índices, transações e constraints adequadas.

### ORM, driver e Drizzle Kit

- **Drizzle ORM** constrói e executa consultas, e mapeia resultados para TypeScript.
- **Driver `pg`/node-postgres** abre conexões e comunica com o PostgreSQL.
- **Drizzle Kit** lê a configuração e o schema para gerar migrations e disponibiliza ferramentas como `studio`.
- **Migrations** são ficheiros SQL versionados que alteram o banco.
- **Seed** insere dados iniciais/de teste. Não é o mesmo que migration.

---

## 2. Ligação à base de dados

O projeto cria o cliente em `src/db/index.ts`:

```ts
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema/index.ts";

export const db = drizzle(process.env.DATABASE_URL!, {
  logger: true,
  schema,
});
```

O `schema` registado permite usar as consultas relacionais tipadas `db.query...`. A opção `logger: true` imprime queries SQL; em produção, avalia se esse nível de logging é apropriado e se não expõe dados sensíveis nos parâmetros/logs.

### Connection string

Exemplo de URL local:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/futvila_kiaxi
```

Não coloques credenciais reais no código nem as publiques. Mantém `.env` fora do controlo de versão e usa segredos do ambiente de deploy em produção.

`drizzle(process.env.DATABASE_URL!)` usa `!` para dizer ao TypeScript que a variável existe. Isso não valida a variável em runtime. O projeto pode validar a configuração com o schema de ambiente que já usa em `src/config/env.ts`.

### Pool e encerramento

`node-postgres` pode usar um `Pool` para reutilizar conexões. O pool deve ter limites adequados à aplicação e ao limite de conexões do servidor. Para encerrar graciosamente, fecha o pool no hook de encerramento da aplicação. Se precisares de gerir o pool explicitamente, cria-o com `pg.Pool`, passa-o ao Drizzle e guarda a instância para terminar com `pool.end()`.

Não abras uma nova ligação por query nem cries pools repetidos por requisição.

---

## 3. Configuração do Drizzle Kit

O projeto tem `drizzle.config.ts`:

```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema/**/*.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

- `schema`: ficheiros TypeScript que descrevem o schema.
- `out`: diretório de saída das migrations e metadados.
- `dialect`: dialeto PostgreSQL.
- `dbCredentials`: conexão usada por comandos do Kit que precisam falar com o banco.

Script existente:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio"
  }
}
```

O fluxo normal code-first é:

1. editar os schemas TypeScript;
2. gerar migration com `npm run db:generate`;
3. inspecionar o SQL produzido em `drizzle/`;
4. aplicar com `npm run db:migrate`;
5. versionar a migration juntamente com a alteração do schema.

Gerar uma migration não altera automaticamente a base de dados. `migrate` aplica migrations pendentes.

---

## 4. Definir tabelas PostgreSQL

O schema representa a estrutura pretendida do banco. Um exemplo equivalente ao estilo do projeto:

```ts
import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", [
  "USER",
  "ADMIN",
  "PLAYER",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: text("password").notNull(),
  active: boolean("active").notNull().default(true),
  role: userRole("role").notNull().default("USER"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
```

O primeiro argumento de `pgTable` é o nome SQL da tabela. Cada propriedade do segundo argumento é uma coluna TypeScript; o argumento da função de coluna permite escolher o nome SQL. Ex.: `createdAt` no TypeScript mapeia para `created_at`.

### Tipos de coluna comuns em PostgreSQL

Os builders importam-se de `drizzle-orm/pg-core`.

| Builder | Uso comum |
|---|---|
| `uuid()` | IDs UUID. `defaultRandom()` gera UUID aleatório no PostgreSQL. |
| `text()` | Texto sem limite declarado no schema. |
| `varchar({ length })` | Texto com tamanho máximo. |
| `char({ length })` | Texto de tamanho fixo. |
| `boolean()` | `true`/`false`. |
| `integer()`, `smallint()`, `bigint()` | Números inteiros; `bigint` pode ser mapeado como `number` ou `bigint`, conforme configuração. |
| `serial()`, `smallserial()`, `bigserial()` | Inteiros com sequência/autoincremento; para schemas novos, avalia também identity columns. |
| `numeric({ precision, scale })`, `decimal()` | Valores decimais exatos, úteis para dinheiro; escolhe conscientemente a representação JavaScript. |
| `real()`, `doublePrecision()` | Ponto flutuante aproximado. Não são ideais para valores monetários. |
| `timestamp({ withTimezone })`, `date()`, `time()` | Datas e horas. |
| `interval()` | Duração/intervalo PostgreSQL. |
| `json()`, `jsonb()` | JSON; `jsonb` é normalmente preferido para consultas/indexação de documentos. |
| `bytea()` | Dados binários. |
| `enum(...)` ou `pgEnum(...)` | Valores limitados a uma enumeração. |
| `array()` em coluna compatível | Arrays PostgreSQL, por exemplo `text().array()`. |
| `customType()` | Tipos PostgreSQL especializados que não estejam cobertos pelo builder padrão. |

Drizzle também expõe tipos PostgreSQL específicos, como `inet`, `cidr`, `macaddr`, tipos geométricos e outros. Consulta a referência oficial do dialeto quando precisares de um tipo especializado; não tentes guardar tudo como `text` sem considerar validação e operadores do banco.

### Tipos TypeScript e valores de banco

O tipo TypeScript da propriedade pode não ser exatamente a representação do PostgreSQL. Exemplos:

- PostgreSQL `numeric` pode ser devolvido como string para preservar precisão;
- `bigint` pode ser devolvido como `bigint` ou `number`, conforme configuração;
- `timestamp with time zone` normalmente é representado por `Date` no driver;
- colunas nullable são tipadas com `null`;
- defaults tornam certos campos opcionais no tipo de insert.

Verifica o tipo inferido do schema e configura `mode`/mapeamento quando o builder oferecer opções. Não converte valores financeiros para `number` sem analisar erro de precisão.

---

## 5. Nulabilidade, defaults e identidade

### `notNull()`

Marca uma coluna como `NOT NULL` no banco e como não anulável no tipo de leitura:

```ts
name: varchar("name", { length: 255 }).notNull()
```

Sem `.notNull()`, a coluna normalmente aceita `NULL` e o tipo de leitura inclui `null`.

### `default()` e `defaultNow()`

O default é aplicado pelo banco quando o insert omite a coluna:

```ts
role: userRole("role").notNull().default("USER"),
createdAt: timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow(),
```

O tipo de insert torna esses valores opcionais, mas o tipo de leitura continua a refletir o valor que a linha possui.

### `defaultRandom()`

Para UUID:

```ts
id: uuid("id").defaultRandom().primaryKey()
```

Confirma que a função/versão de PostgreSQL usada pela migration é compatível.

### Defaults não substituem regras de domínio

Um default de banco garante um valor se o insert não o fornecer. Ele não valida sozinho as regras completas da aplicação; combina defaults com `NOT NULL`, `CHECK`, `UNIQUE` e validação de entrada conforme necessário.

---

## 6. Chaves, constraints e índices

As constraints do banco protegem os dados mesmo se outra aplicação ou script escrever diretamente na base.

### Primary key

```ts
id: uuid("id").defaultRandom().primaryKey()
```

Uma chave primária é única e não nula.

### Unique

```ts
email: varchar("email", { length: 255 }).notNull().unique()
```

O banco impede valores duplicados. A validação prévia no service ajuda a produzir mensagens amigáveis, mas não evita concorrência; captura também conflitos de constraint no banco.

Unique composto:

```ts
import { pgTable, uuid, varchar, unique } from "drizzle-orm/pg-core";

export const membership = pgTable(
  "membership",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    teamId: uuid("team_id").notNull(),
    userId: uuid("user_id").notNull(),
    role: varchar("role", { length: 30 }).notNull(),
  },
  (table) => [
    unique("membership_team_user_unique").on(table.teamId, table.userId),
  ],
);
```

### Foreign key

```ts
userId: uuid("user_id")
  .notNull()
  .references(() => users.id, { onDelete: "cascade" })
```

`onDelete` pode ser configurado conforme a regra: `cascade`, `restrict`, `no action`, `set null` ou `set default` (a compatibilidade e as condições dependem do schema e PostgreSQL).

Use `cascade` apenas quando apagar o pai realmente deve apagar dependentes. Para dados financeiros/auditáveis, uma cascata pode ser inadequada.

### Foreign key composta

```ts
import { foreignKey } from "drizzle-orm/pg-core";

export const assignments = pgTable(
  "assignments",
  {
    tenantId: uuid("tenant_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.tenantId, table.userId],
      foreignColumns: [tenantUsers.tenantId, tenantUsers.userId],
      name: "assignments_tenant_user_fk",
    }),
  ],
);
```

### Check constraint

```ts
import { check, integer, pgTable, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stock: integer("stock").notNull(),
  },
  (table) => [
    check("products_stock_nonnegative", sql`${table.stock} >= 0`),
  ],
);
```

Usa `CHECK` para invariantes locais da linha. Regras que dependem de várias linhas ou chamadas externas normalmente exigem outra estratégia.

### Índices

```ts
import { index, uniqueIndex, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id").notNull(),
    title: text("title").notNull(),
  },
  (table) => [
    index("posts_author_idx").on(table.authorId),
    uniqueIndex("posts_title_author_unique").on(table.authorId, table.title),
  ],
);
```

Índices aceleram certas leituras e joins, mas consomem espaço e tornam inserts/updates mais caros. Cria-os com base em consultas reais, não em todas as colunas indiscriminadamente.

PostgreSQL suporta índices parciais, funcionais e métodos específicos. Drizzle permite expressões SQL em APIs de índice; confirma os métodos disponíveis para a versão instalada e inspeciona a migration gerada.

### Primary key composta

```ts
import { primaryKey, pgTable, uuid } from "drizzle-orm/pg-core";

export const teamUsers = pgTable(
  "team_users",
  {
    teamId: uuid("team_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.teamId, table.userId] }),
  ],
);
```

---

## 7. Relações entre tabelas

As relações têm dois aspetos diferentes:

1. **Foreign keys e constraints SQL** protegem a integridade referencial no banco.
2. **`relations()` do Drizzle** descreve relações para as consultas relacionais tipadas. Não substitui a foreign key.

Exemplo um-para-muitos:

```ts
import { relations } from "drizzle-orm";
import { pgTable, uuid, text } from "drizzle-orm/pg-core";

export const authors = pgTable("authors", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
});

export const posts = pgTable("posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorId: uuid("author_id")
    .notNull()
    .references(() => authors.id),
  title: text("title").notNull(),
});

export const authorsRelations = relations(authors, ({ many }) => ({
  posts: many(posts),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  author: one(authors, {
    fields: [posts.authorId],
    references: [authors.id],
  }),
}));
```

Exporta as tabelas e relações no index do schema passado a `drizzle(..., { schema })`.

Consulta relacional:

```ts
const authorWithPosts = await db.query.authors.findFirst({
  where: (authors, { eq }) => eq(authors.id, authorId),
  with: {
    posts: true,
  },
});
```

`with` carrega relações declaradas. Seleciona apenas o que a aplicação precisa; carregar relações profundas ou coleções grandes pode produzir payloads caros.

---

## 8. Tipos inferidos do schema

O Drizzle pode inferir o tipo de linha selecionada e o tipo de insert:

```ts
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
```

- `$inferSelect`: formato de leitura (inclui colunas geradas/defaults).
- `$inferInsert`: formato que pode ser passado ao insert; campos com defaults podem ser opcionais.

Também existem helpers genéricos, como `InferSelectModel<typeof users>` e `InferInsertModel<typeof users>`.

Uso:

```ts
async function createUser(data: NewUser) {
  const [created] = await db.insert(users).values(data).returning();
  return created;
}
```

Tipos inferidos são práticos no repositório e perto do schema. Para contratos da camada de aplicação, podes definir DTOs próprios se não quiseres que services dependam dos detalhes Drizzle.

Não uses o tipo completo de leitura para validar body HTTP; o schema Zod/DTO deve refletir os dados permitidos na API, não todos os campos da tabela.

---

## 9. SELECT e consultas

### Seleção simples

```ts
import { eq } from "drizzle-orm";

const rows = await db.select().from(users);

const [user] = await db
  .select()
  .from(users)
  .where(eq(users.email, email))
  .limit(1);
```

Uma query de array pode retornar zero ou mais linhas. Ao fazer `[0]`, o resultado pode ser `undefined`; trate a ausência explicitamente.

### Selecionar colunas específicas

```ts
const rows = await db
  .select({
    id: users.id,
    email: users.email,
  })
  .from(users);
```

Selecionar só as colunas necessárias reduz dados lidos e evita devolver campos sensíveis por acidente.

### Operadores e condições

```ts
import {
  and,
  or,
  eq,
  ne,
  gt,
  gte,
  lt,
  lte,
  like,
  ilike,
  inArray,
  isNull,
  isNotNull,
  between,
} from "drizzle-orm";

const results = await db
  .select()
  .from(users)
  .where(
    and(
      eq(users.active, true),
      or(ilike(users.name, "%ana%"), eq(users.role, "ADMIN")),
    ),
  );
```

Operadores SQL comuns incluem `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `and`, `or`, `not`, `inArray`, `notInArray`, `isNull`, `isNotNull`, `like`, `ilike`, `between`, `exists` e `notExists`. Usa o operador que corresponda à semântica pretendida.

Não compares valores nulos com `eq(column, null)`; usa `isNull(column)`/`isNotNull(column)`.

### Ordenação, limite e offset

```ts
import { asc, desc } from "drizzle-orm";

const page = await db
  .select()
  .from(users)
  .orderBy(desc(users.createdAt), asc(users.id))
  .limit(20)
  .offset(40);
```

Paginação por `offset` é simples, mas offsets altos podem ficar lentos e mudanças concorrentes podem deslocar resultados. Para grandes conjuntos, considera cursor/keyset pagination com ordenação estável e uma condição baseada na última chave recebida.

### Agregações e `groupBy`

```ts
import { count, countDistinct, avg, sum, max, min } from "drizzle-orm";

const totals = await db
  .select({
    role: users.role,
    total: count(),
  })
  .from(users)
  .groupBy(users.role);
```

Para expressões SQL customizadas, usa `sql` e fornece alias quando o resultado for usado como campo tipado:

```ts
import { sql } from "drizzle-orm";

const result = await db
  .select({
    total: sql<number>`count(*)`.mapWith(Number).as("total"),
  })
  .from(users);
```

O tipo genérico do `sql<T>` é uma afirmação TypeScript; não converte automaticamente o valor vindo do driver. Usa `.mapWith(...)` quando precisares de conversão real e confirma o comportamento do driver.

### JOINs

```ts
const rows = await db
  .select({
    userId: users.id,
    email: users.email,
    tokenId: refreshTokens.id,
  })
  .from(users)
  .leftJoin(refreshTokens, eq(refreshTokens.userId, users.id));
```

Drizzle suporta `innerJoin`, `leftJoin`, `rightJoin`, `fullJoin` e joins laterais conforme o dialeto/API. Joins podem produzir valores anuláveis em colunas da tabela opcional; respeita os tipos inferidos.

Usa aliases quando a mesma tabela participa mais de uma vez num join.

### `distinct` e `distinct on`

PostgreSQL suporta `DISTINCT ON`; o Drizzle disponibiliza APIs para distinct conforme o dialeto. A ordem do `ORDER BY` precisa estar coerente com a expressão `DISTINCT ON` para que a linha escolhida seja previsível.

### SQL explícito

Para funcionalidades complexas do PostgreSQL que não estão expressas convenientemente no builder, usa a tag `sql`:

```ts
import { sql } from "drizzle-orm";

const rows = await db.execute(sql`
  select id, email
  from ${users}
  where ${users.role} = ${"ADMIN"}
`);
```

Valores interpolados pela tag são parametrizados. **Não concatena strings de entrada do usuário dentro de SQL**. Para nomes de colunas/tabelas dinâmicos, usa identificadores do schema/`sql.identifier` com uma lista permitida, nunca nomes arbitrários enviados pelo cliente.

### CTEs (`WITH`)

CTEs permitem estruturar consultas em subqueries nomeadas:

```ts
const recentUsers = db.$with("recent_users").as(
  db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(gte(users.createdAt, cutoff)),
);

const result = await db
  .with(recentUsers)
  .select()
  .from(recentUsers);
```

CTEs podem ser usadas com selects e, em APIs/dialetos suportados, com insert/update/delete. Confirma o SQL e o plano de execução no PostgreSQL quando desempenho for importante.

---

## 10. INSERT

### Inserir uma linha

```ts
await db.insert(users).values({
  name: "Ana Silva",
  email: "ana@example.com",
  password: passwordHash,
});
```

Campos com default podem ser omitidos. Campos obrigatórios sem default devem ser fornecidos.

### `returning()`

PostgreSQL permite receber as linhas afetadas:

```ts
const [created] = await db
  .insert(users)
  .values({
    name: "Ana Silva",
    email: "ana@example.com",
    password: passwordHash,
  })
  .returning();
```

Ou selecionar apenas os campos necessários:

```ts
const [created] = await db
  .insert(users)
  .values(input)
  .returning({ id: users.id, email: users.email });
```

`returning()` não é obrigatório. Usa-o quando o chamador precisa dos dados inseridos, como um ID gerado. Se não precisas do retorno, omite-o.

### Inserir várias linhas

```ts
await db.insert(users).values([
  { name: "Ana", email: "ana@example.com", password: hashA },
  { name: "Rui", email: "rui@example.com", password: hashR },
]);
```

### Conflitos e upsert no PostgreSQL

Ignorar conflito:

```ts
await db
  .insert(users)
  .values(input)
  .onConflictDoNothing({ target: users.email });
```

Inserir ou atualizar:

```ts
await db
  .insert(users)
  .values(input)
  .onConflictDoUpdate({
    target: users.email,
    set: { name: input.name },
  });
```

Usa upsert quando essa é a semântica do caso de uso. Não o uses para esconder erros de integridade que deveriam ser reportados.

### `insert ... select`

É possível inserir o resultado de uma consulta noutra tabela. Confirma que as colunas projetadas e os tipos correspondem aos da tabela de destino.

---

## 11. UPDATE

```ts
await db
  .update(users)
  .set({ name: "Ana Silva" })
  .where(eq(users.id, userId));
```

**Importante:** sem `.where(...)`, um update pode alterar todas as linhas da tabela. Trata a ausência de filtro como uma operação perigosa e revê-a cuidadosamente.

### Null e `undefined`

- `undefined` em `.set()` é ignorado;
- `null` grava SQL `NULL`, se a coluna aceitar nulo.

```ts
.set({ name: undefined }) // não altera name
.set({ optionalField: null }) // define NULL
```

Valida cuidadosamente objetos parciais recebidos da API para evitar que um campo omitido seja confundido com uma intenção de limpar valor.

### Operações SQL dentro do update

```ts
import { sql } from "drizzle-orm";

await db
  .update(counters)
  .set({ value: sql`${counters.value} + 1` })
  .where(eq(counters.id, counterId));
```

Expressões atómicas podem evitar padrões de leitura-modificação-gravação vulneráveis a concorrência. Para operações que alteram várias linhas/tabelas como uma unidade, usa transação.

### `returning()` no update

```ts
const [updated] = await db
  .update(users)
  .set({ name: "Ana" })
  .where(eq(users.id, userId))
  .returning({ id: users.id, name: users.name });
```

Se não usas as linhas retornadas, remove `returning()`. O comando continua a executar e a Promise resolve quando o banco conclui a operação.

---

## 12. DELETE

```ts
await db.delete(users).where(eq(users.id, userId));
```

Sem `where`, apaga todas as linhas. Usa soft delete (`deletedAt`, por exemplo) apenas quando a regra do domínio exige retenção/recuperação; considera os efeitos em consultas, índices e privacidade.

### `returning()` no delete

```ts
const [deleted] = await db
  .delete(users)
  .where(eq(users.id, userId))
  .returning({ id: users.id });
```

Tal como no insert/update, o retorno é opcional e útil quando o chamador precisa saber quais linhas foram removidas.

---

## 13. Promise e execução das queries

As queries do Drizzle são entãoables: podem ser aguardadas com `await` ou encadeadas com `.then()`. Construir uma query e executá-la são coisas relacionadas, mas convém manter claro no código quando a operação é aguardada.

### `async`/`await`

Forma geralmente mais legível:

```ts
async function findUser(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return user ?? null;
}
```

Erros assíncronos propagam-se como rejeição/throw e podem ser tratados com `try/catch` no limite adequado.

### `.then()`

```ts
const usersPromise = db.select().from(users);

usersPromise.then((rows) => {
  console.log(rows);
});
```

`then()` é válido, mas não mistures estilos sem necessidade. Se o chamador precisa esperar o resultado, retorna/aguarda a Promise para não criar trabalho em background sem tratamento de erros.

### `Promise.all`

Para operações independentes:

```ts
const [userRows, matchRows] = await Promise.all([
  db.select().from(users),
  db.select().from(matches),
]);
```

Isso executa as operações concorrentemente. Não uses `Promise.all` para operações que dependem uma da outra nem assumas que várias queries paralelas formam uma transação.

### `Promise.allSettled`

Útil quando é necessário recolher o resultado de cada operação, mesmo que algumas falhem:

```ts
const results = await Promise.allSettled([
  sendNotificationA(),
  sendNotificationB(),
]);
```

Não é um mecanismo de atomicidade de banco; se uma query falha, outras podem já ter sido concluídas.

### Try/catch

```ts
try {
  await db.insert(users).values(input);
} catch (error) {
  // Traduz apenas erros conhecidos; erros inesperados devem ser registados/propagados.
  throw error;
}
```

Não engulas exceções nem devolvas uma resposta de sucesso depois de uma query falhar. O handler de erros global pode ser o lugar adequado para converter erros em HTTP; o repositório/service deve tratar localmente apenas quando consegue acrescentar comportamento correto.

### Query builder e prepared statements

Uma query pode ser preparada e executada mais vezes com parâmetros diferentes:

```ts
import { eq, placeholder } from "drizzle-orm";

const userByEmail = db
  .select()
  .from(users)
  .where(eq(users.email, placeholder("email")))
  .prepare("user_by_email");

const result = await userByEmail.execute({ email: "ana@example.com" });
```

Prepared statements podem reduzir trabalho de preparação em execuções repetidas, mas devem ser medidos; não são automaticamente mais rápidos para toda query.

---

## 14. Transações em detalhe

Uma transação agrupa comandos numa unidade atómica:

- **COMMIT:** todas as alterações são confirmadas;
- **ROLLBACK:** as alterações da transação são desfeitas.

Usa transação quando várias operações no banco precisam ter sucesso ou falhar juntas. Exemplo: criar uma encomenda e as respetivas linhas.

### Transação básica

```ts
const order = await db.transaction(async (tx) => {
  const [createdOrder] = await tx
    .insert(orders)
    .values({ userId, status: "PENDING" })
    .returning();

  await tx.insert(orderItems).values(
    items.map((item) => ({
      orderId: createdOrder.id,
      productId: item.productId,
      quantity: item.quantity,
    })),
  );

  return createdOrder;
});
```

Dentro do callback, usa **`tx`**, não `db`, para todas as queries que precisam pertencer à transação. Se uma operação falhar e o erro escapar do callback, a transação é revertida e a Promise de `transaction()` rejeita.

Se uma query relacionada for executada por `db` em vez de `tx`, ela pode correr fora da transação. Isso quebra a atomicidade esperada.

### Validação e rollback explícito

```ts
await db.transaction(async (tx) => {
  const [account] = await tx
    .select()
    .from(accounts)
    .where(eq(accounts.id, accountId))
    .limit(1);

  if (!account || account.balance < amount) {
    tx.rollback();
  }

  await tx
    .update(accounts)
    .set({ balance: sql`${accounts.balance} - ${amount}` })
    .where(eq(accounts.id, accountId));
});
```

Em vez de `tx.rollback()`, também podes lançar um erro de domínio; se ele escapar da função, o rollback acontece. Escolhe uma abordagem explícita e garante que não capturas o erro dentro do callback e continuas como se estivesse tudo bem.

### Retornar um resultado

O valor retornado pelo callback passa a ser o resultado de `await db.transaction(...)`:

```ts
const created = await db.transaction(async (tx) => {
  const [row] = await tx.insert(users).values(input).returning();
  return row;
});
```

O retorno do callback não altera a atomicidade; se o callback concluir normalmente, a transação faz commit. Se lançar um erro, faz rollback.

### Savepoints / transações aninhadas

Drizzle suporta transações aninhadas como savepoints:

```ts
await db.transaction(async (tx) => {
  await tx.insert(auditLog).values(entry);

  await tx.transaction(async (nestedTx) => {
    await nestedTx.insert(optionalRecords).values(rows);
  });
});
```

Savepoints permitem reverter uma parte interna sem necessariamente reverter todo o bloco, dependendo de como a exceção é tratada. Testa o fluxo com o driver e a versão instalados; não confundas transação aninhada com abrir uma conexão independente.

### Isolamento PostgreSQL

O PostgreSQL oferece níveis:

- `read uncommitted` (no PostgreSQL comporta-se como `read committed`);
- `read committed` (padrão habitual);
- `repeatable read`;
- `serializable`.

Configuração Drizzle:

```ts
await db.transaction(
  async (tx) => {
    // operações
  },
  {
    isolationLevel: "serializable",
    accessMode: "read write",
    deferrable: false,
  },
);
```

O nível mais forte pode reduzir anomalias, mas aumentar conflitos/retries e custo. Escolhe com base no requisito e entende os fenómenos de concorrência. `serializable` pode abortar uma transação concorrente; a aplicação pode precisar repetir a unidade de trabalho com limites e tratamento de erros.

### O que não colocar dentro da transação

Evita chamadas lentas a serviços externos (email, HTTP, pagamentos) enquanto manténs uma transação aberta. Isso prende uma conexão e locks durante a espera. Para consistência entre banco e eventos externos, considera outbox pattern ou uma estratégia de compensação.

### Exemplo aplicado: troca de refresh token

Revogar um token e inserir o próximo deve ser atómico:

```ts
await db.transaction(async (tx) => {
  await tx
    .update(refreshToken)
    .set({ revokeAt: new Date() })
    .where(eq(refreshToken.id, storedToken.id));

  await tx.insert(refreshToken).values({
    userId: storedToken.userId,
    tokenHash: newTokenHash,
    expiresAt: newExpiresAt,
  });
});
```

Para impedir reutilização concorrente, não basta assumir que duas queries sequenciais resolvem todos os casos. Considera uma atualização condicional (`WHERE revoke_at IS NULL`) e verifica `RETURNING`/quantidade de linhas afetadas; se nenhuma linha foi revogada, rejeita a troca. Acrescenta constraints/índices adequados e testa pedidos concorrentes.

---

## 15. Migrations

Migration é uma alteração versionada do schema. Não é só uma cópia do schema atual: é a sequência reproduzível de mudanças necessárias para levar uma base antiga ao formato novo.

### Gerar

```powershell
npm run db:generate
```

Drizzle Kit compara o schema TypeScript com os snapshots/migrations anteriores e escreve SQL em `drizzle/`.

### Inspecionar

Antes de aplicar ou publicar:

- lê o SQL gerado;
- confirma constraints, defaults, nomes e ordem;
- verifica se uma alteração destrutiva apaga/transforma dados;
- planeia backfill para colunas novas não anuláveis;
- pensa em locking/duração para tabelas grandes.

Geração automática não substitui revisão humana. Renomeações podem ser interpretadas como drop + add, o que pode destruir dados; edita a migration conscientemente para expressar `ALTER ... RENAME` quando apropriado.

### Aplicar

```powershell
npm run db:migrate
```

Aplica migrations pendentes na base configurada. Confirma `DATABASE_URL` antes de correr, especialmente em produção.

### Fluxo de equipa/produção

- versiona migrations; não as apagues/recries depois de aplicadas em ambientes partilhados;
- cada ambiente deve aplicar a mesma sequência;
- usa backups e rollout seguro para alterações destrutivas;
- considera migrations expand/contract: adicionar campo compatível, migrar dados/app, remover campo antigo numa entrega posterior;
- não alteres diretamente o schema de produção sem migration reproduzível.

### `push` versus migrations

Drizzle Kit possui workflows diferentes, incluindo sincronização direta do schema em ambientes adequados. Para equipas e produção, migrations versionadas são normalmente mais auditáveis e reproduzíveis. Não mistures métodos sem uma política clara.

---

## 16. Seed e dados de desenvolvimento

Seed insere dados de exemplo; migration altera estrutura. Não confundas os dois e não uses seed de desenvolvimento com dados reais.

### Seed manual com Faker já instalado

Exemplo de função idempotente para dados de teste:

```ts
import { faker } from "@faker-js/faker";
import { db } from "./index.ts";
import { users } from "./schema/user.ts";

async function seedUsers() {
  const rows = Array.from({ length: 10 }, () => ({
    name: faker.person.fullName(),
    email: faker.internet.email().toLowerCase(),
    password: "hash-de-teste-gerado-corretamente",
  }));

  await db
    .insert(users)
    .values(rows)
    .onConflictDoNothing({ target: users.email });
}

await seedUsers();
```

Em código real, nunca grava uma senha em texto simples. Para seed de autenticação, usa o mesmo algoritmo de hash ou credenciais descartáveis próprias do ambiente de teste.

Seed repetível deve considerar unicidade, foreign keys e ordem de inserção. Não apagues tabelas de produção como parte de um seed.

### `drizzle-seed`

`drizzle-seed` é um pacote opcional para gerar dados falsos, determinísticos e relacionados. Não faz parte das dependências atuais do projeto. Se decidires usá-lo, instala-o deliberadamente e consulta a documentação da versão compatível:

```powershell
npm install -D drizzle-seed
```

Uso ilustrativo:

```ts
import { seed } from "drizzle-seed";
import { db } from "./index.ts";
import * as schema from "./schema/index.ts";

await seed(db, schema, { count: 20, seed: 12345 });
```

Dados determinísticos ajudam a reproduzir testes. Verifica constraints e relações existentes: seed genérico pode precisar de refinements para gerar valores que respeitem as regras do domínio.

---

## 17. Tipos especiais de consulta

### Subqueries

Uma query pode ser usada como subquery. Usa `.as("alias")` quando precisares de nomear colunas/consultas no SQL externo.

### Views e materialized views

Drizzle permite declarar views e materialized views para representar consultas reutilizáveis no schema. A atualização de materialized views continua a ser uma operação PostgreSQL (`REFRESH MATERIALIZED VIEW`) e precisa de estratégia de atualização.

### Constraints e triggers

Constraints comuns podem ser declaradas no schema. Para recursos PostgreSQL menos comuns, triggers ou extensões, usa migrations SQL explícitas e mantém a migration como fonte de verdade. Nem todo objeto do PostgreSQL é representado automaticamente por um builder Drizzle.

### Batch

PostgreSQL não tem a mesma API `$with`/batch de todos os dialetos; não assumes que exemplos de SQLite ou D1 se aplicam. Usa transações e múltiplas queries de forma explícita conforme o driver.

---

## 18. Segurança e fiabilidade

1. **Queries parametrizadas:** valores passados por builders e pela tag `sql` são parametrizados. Não concatena input do usuário em SQL.
2. **Least privilege:** o usuário PostgreSQL da aplicação deve ter apenas permissões necessárias; migrations podem usar credenciais separadas.
3. **Constraints no banco:** validações da API não substituem `NOT NULL`, `UNIQUE`, foreign keys e checks.
4. **Tratamento de erros:** não escondas erros de conexão, timeout ou constraints.
5. **Timeouts e pool:** configura e monitora conexões em função da carga.
6. **Transações curtas:** reduz locks e retenção de conexão.
7. **Índices medidos:** usa `EXPLAIN (ANALYZE, BUFFERS)` em ambiente apropriado para investigar consultas; `ANALYZE` executa a query, portanto cuidado com queries que mutam dados.
8. **Dados sensíveis:** seleciona explicitamente colunas públicas; não devolvas password hashes, tokens ou segredos.
9. **Paginação e limites:** endpoints não devem carregar coleções ilimitadas.
10. **Concorrência:** constraints e atualizações condicionais são importantes para evitar race conditions.

---

## 19. Padrão de repository com Drizzle

É comum encapsular consultas numa classe/função de repositório:

```ts
import type { db } from "../../db/index.ts";
import { eq } from "drizzle-orm";
import { users } from "../../db/schema/user.ts";

export class UserRepository {
  constructor(private readonly database: typeof db) {}

  async findByEmail(email: string) {
    const [user] = await this.database
      .select({
        id: users.id,
        email: users.email,
        password: users.password,
        role: users.role,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user ?? null;
  }
}
```

Boas práticas:

- injeta a instância `db` em vez de abrir conexões dentro de cada método;
- seleciona os campos necessários;
- define claramente se ausência significa `null`, `undefined` ou erro;
- mantém queries e mapeamentos de persistência no repository;
- services recebem contratos da aplicação quando a independência da implementação for importante;
- não escondas falhas do banco convertendo-as silenciosamente para `null`.

Para transações que envolvem vários repositórios, considera passar uma unidade de trabalho/instância transacional `tx`, ou compor o caso de uso num local que controla a transação. Evita misturar queries de `db` com queries de `tx`.

---

## 20. Erros e constraints

Uma constraint `UNIQUE` é a garantia final contra duplicados. Fazer primeiro `SELECT` e depois `INSERT` não evita duas requisições concorrentes inserirem o mesmo valor:

```text
Pedido A: SELECT -> não existe
Pedido B: SELECT -> não existe
Pedido A: INSERT
Pedido B: INSERT -> conflito UNIQUE
```

Mantém a constraint no banco e trata o erro de conflito do driver no limite adequado, traduzindo-o para erro de domínio/HTTP conhecido. Não transformes qualquer erro de banco em “email já existe”; timeout e falha de conexão são diferentes.

---

## 21. Drizzle Studio

O projeto tem:

```powershell
npm run db:studio
```

O Studio permite explorar tabelas e dados ligados à URL configurada no ambiente. Confirma sempre qual `DATABASE_URL` está ativa e evita editar dados de produção sem processo/autorizações apropriados.

---

## 22. Checklist de uma alteração de schema

- [ ] Atualizei o schema TypeScript.
- [ ] Escolhi tipos, nulabilidade, defaults e constraints adequados.
- [ ] Considerei foreign keys, `onDelete`, índices e unicidade.
- [ ] Gerei a migration.
- [ ] Revisei o SQL gerado e possíveis perdas/locks de dados.
- [ ] Apliquei a migration numa base local/teste.
- [ ] Atualizei tipos, repositórios e testes.
- [ ] Confirmei que dados sensíveis não são selecionados/devolvidos por engano.
- [ ] Versionei schema e migration juntos.

## 23. Checklist de uma query

- [ ] A query filtra as linhas pretendidas?
- [ ] Um `UPDATE` ou `DELETE` tem `where` correto?
- [ ] A projeção seleciona só os campos necessários?
- [ ] A query tem limite/paginação quando pode retornar muitos dados?
- [ ] O acesso concorrente precisa de transação ou update atómico?
- [ ] Erros e ausência de resultados têm semânticas distintas?
- [ ] Os índices suportam os filtros e ordenações reais?
- [ ] Os valores de entrada são parametrizados?

---

## 24. Referências oficiais

- [Drizzle ORM — PostgreSQL column types](https://orm.drizzle.team/docs/column-types/pg)
- [Drizzle ORM — Select](https://orm.drizzle.team/docs/select)
- [Drizzle ORM — Insert](https://orm.drizzle.team/docs/insert)
- [Drizzle ORM — Update](https://orm.drizzle.team/docs/update)
- [Drizzle ORM — Delete](https://orm.drizzle.team/docs/delete)
- [Drizzle ORM — Joins](https://orm.drizzle.team/docs/joins)
- [Drizzle ORM — Relations](https://orm.drizzle.team/docs/relations)
- [Drizzle ORM — Transactions](https://orm.drizzle.team/docs/transactions)
- [Drizzle ORM — Indexes and constraints](https://orm.drizzle.team/docs/indexes-constraints)
- [Drizzle ORM — Migrations](https://orm.drizzle.team/docs/migrations)
- [Drizzle ORM — Drizzle Kit](https://orm.drizzle.team/docs/kit-overview)
- [Drizzle ORM — Seed](https://orm.drizzle.team/docs/seed-overview)
- [node-postgres — Pooling](https://node-postgres.com/features/pooling)

As APIs evoluem. Confirma a documentação e o SQL gerado para a versão declarada no `package.json`, especialmente ao usar funcionalidades PostgreSQL avançadas.
