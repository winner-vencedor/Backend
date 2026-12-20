import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import type { ResetPasswordController } from "../../controllers/auth/reset-password.controller.ts";
import { z } from "zod";

type resetPasswordRouteOptions={
  controller:Pick<ResetPasswordController,"handle">
}

export const resetPassword: FastifyPluginAsyncZod<resetPasswordRouteOptions> = async (server,{controller}) => {
  server.post(
    "/reset-password",
    {
      schema: {
        tags:['auth'],
        body: z.object({
          token: z.string(),
          password: z
            .string()
            .min(8, "A senha deve ter pelo menos 8 caracteres")
            .regex(/[!@#$%^&*(),.?":{}|<>]/, {
              message: "A senha deve conter pelo menos um caractere especial",
            }),
        }),
        response: {
          200: z.object({
            message:z.string()
          }),
          400:z.object({
            message:z.string()
          }),
        },
      },
    },
    controller.handle
    
  );
};
