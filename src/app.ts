import "dotenv/config";
import fastify from "fastify";
import {
  validatorCompiler,
  serializerCompiler,
  type ZodTypeProvider,
  jsonSchemaTransform,
} from "fastify-type-provider-zod";
import { fastifySwagger } from "@fastify/swagger";
import { fastifySwaggerUi } from "@fastify/swagger-ui";
import cors from "@fastify/cors";
import jwt from "./plugins/jwt.ts";
import fastifyHelmet from "@fastify/helmet";
import { AppError } from "./shared/errors/app-error.ts";
import cookie from "./plugins/cookie.ts";
import type { FastifyRequest, FastifyReply } from "fastify";
import { createProfileController } from "./containers/profile.container.ts";
import { createAuthControllers } from "./containers/auth.container.ts";
import { createMemberShipRequestControllers } from "./containers/membership-request.container.ts";
import { ProfileRoutes } from "./routes/dashboard/profile/index.ts";
import { AdminMemberShipRequestRoutes } from "./routes/admin/membership-request/index.ts";
import { UserMemberShipRequestRoutes } from "./routes/dashboard/membership-request/index.ts";
import { authRoutes } from "./routes/auth/index.ts";

const server = fastify({
  logger: true,
}).withTypeProvider<ZodTypeProvider>();

server.register(fastifyHelmet);

server.register(fastifySwagger, {
  openapi: {
    info: {
      title: "FutVila-Kiaxi API",
      version: "1.0.0",
    },
  },
  transform: jsonSchemaTransform,
});

server.register(fastifySwaggerUi, {
  routePrefix: "/vila-kiaxi/api-docs",
});

server.register(cors, {
  origin: process.env.FRONTEND_URL,
  credentials: true,
});

server.register(cookie);
server.register(jwt);

server.setValidatorCompiler(validatorCompiler);
server.setSerializerCompiler(serializerCompiler);

const controllers = createAuthControllers(server);
const memberShipRequestControllers = createMemberShipRequestControllers();
const profileControllers = createProfileController();

server.register(authRoutes, {
  prefix: "/auth",
  controllers,
});

server.decorate(
  "authenticated",
  async function (request: FastifyRequest, reply: FastifyReply) {
    try {
      await request.jwtVerify();
    } catch {
      return reply.status(401).send({ error: "Token inválido ou expirado" });
    }
  },
);

server.decorate(
  "isAdmin",

  async function (request: FastifyRequest, reply: FastifyReply) {
    if (request.user.role !== "ADMIN") {
      return reply.status(403).send({
        message: "forbiden",
      });
    }
  },
);

server.register(AdminMemberShipRequestRoutes, {
  prefix: "/admin",
  controllers: memberShipRequestControllers,
});

server.register(UserMemberShipRequestRoutes, {
  prefix: "/dashboard",
  controllers: memberShipRequestControllers,
});

server.register(ProfileRoutes, {
  prefix: "/dashboard/profile",
  controllers: profileControllers,
});

server.setErrorHandler((error, request, reply) => {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({ message: error.message });
  }

  request.log.error(error);
  const statusCode =
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
      ? error.statusCode
      : 500;
  const errorMessage =
    error instanceof Error ? error.message : "Erro interno do servidor";

  return reply.status(statusCode).send({
    message: statusCode >= 500 ? "Erro interno do servidor" : errorMessage,
  });
});

export { server };
