import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import type { logoutController as LogoutController } from "../../controllers/auth/logout.controller.ts"
import { z } from "zod"

type LogoutRouteOptions = {
  controller: Pick<LogoutController, "logout">
}

export const userLogout: FastifyPluginAsyncZod<LogoutRouteOptions> =
  async (server, { controller }) => {
    server.post(
      "/logout",
      {
        preHandler:server.authenticated,
        schema: {
          tags: ["auth"],
          response: {
            200: z.object({
              message: z.string(),
            }),
          },
        },
      },
      controller.logout,
    )
  }