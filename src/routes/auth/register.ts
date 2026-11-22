import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import type { RegisterController } from "../../controllers/auth/register.controller.ts"
import { registerSchema, registerResponse } from "../../lib/zod/register-schema.ts"
import { z } from "zod"

type RegisterRouteOptions = {
  controller: Pick<RegisterController, "register">
}

export const registerUser: FastifyPluginAsyncZod<RegisterRouteOptions> =
  async (server, { controller }) => {
    server.post(
      "/register",
      {
        schema: {
          tags: ["register"],
          summary: "register user",
          body: registerSchema,
          response: {
            201: registerResponse,
            409: z.object({
              message: z.string(),
            }),
          },
        },
      },
      controller.register,
    )
  }