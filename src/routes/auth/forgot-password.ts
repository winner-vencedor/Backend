import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { ForgotPassword as ForgotPasswordController } from "../../controllers/auth/forgot-password.controller.ts";
import { z } from "zod";

type ForgotPasswordRouteOptions = {
  controller: Pick<ForgotPasswordController, "handle">;
};

export const forgotPassword: FastifyPluginAsyncZod<ForgotPasswordRouteOptions> =
  async (server, { controller }) => {
    server.post(
      "/forgot-password",
      {
        schema: {
          body: z.object({
            email: z.string().email(),
          }),
          response: {
            200: z.object({
              message: z.string(),
            }),
            404: z.object({
              message: z.string(),
            }),
          },
        },
      },
      controller.handle,
    );
  };
