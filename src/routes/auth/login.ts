import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { loginController as LoginController } from "../../controllers/auth/login.controller.ts";
import { loginSchema } from "../../lib/zod/auth/login-schema.ts";
import { z } from "zod";

type LoginRouteOptions = {
  controller: Pick<LoginController, "Login">
}

export const userLogin: FastifyPluginAsyncZod<LoginRouteOptions> =
  async (server, { controller }) => {
  server.post(
    "/login",
    {
      schema: {
        tags: [`auth`],
        summary: `user login`,
        description: `this route make user login`,
        body: loginSchema,
        response:{
          200: z.object(
            {
              message:z.string(),
              role:z.enum(["USER","ADMIN","PLAYER"]),
            }
          ),
          401: z.object({
            message: z.string(),
          }),
        },
      },
    },
    controller.Login,
  );
};
