import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import type { refreshTokenController as RefreshController } from "../../controllers/auth/refresh.controller.ts"
import { z } from "zod"

type RefreshRouteOptions = {
  controller: Pick<RefreshController, "refreshController">
}

export const userRefreshToken: FastifyPluginAsyncZod<RefreshRouteOptions> =
  async (server, { controller }) => {
    server.post(
      "/refresh",
      {
        schema: {
          tags:['auth'],
          response: {
            200: z.object({
              message: z.string(),
            }).describe("sucess refreshToken"),
            401: z.object({
              message: z.string(),
            }).describe("UNAUTHORIZED"),
          },
        },
      },
      controller.refreshController,
    )
  }

