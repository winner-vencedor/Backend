import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import type { createAuthControllers } from "../../containers/auth.container.ts"

import { registerUser } from "./register.ts"
import { userLogin } from "./login.ts"
import { userRefreshToken } from "./refresh.ts"
import { userLogout } from "./logout.ts"
import { forgotPassword } from "./forgot-password.ts"
import { resetPassword } from "./reset-password.ts"

type AuthRoutesOptions = {
  controllers: ReturnType<typeof createAuthControllers>
}

export const authRoutes: FastifyPluginAsyncZod<AuthRoutesOptions> =
  async (server, { controllers }) => {
    server.register(registerUser, {
      controller: controllers.register,
    })

    server.register(userLogin, {
      controller: controllers.login,
    })

    server.register(userRefreshToken, {
      controller: controllers.refresh,
    })

    server.register(userLogout, {
      controller: controllers.logout,
    })

    server.register(forgotPassword, {
      controller: controllers.forgotPassword,
    })

    server.register(resetPassword, {
      controller: controllers.resetPassword,
    })
  }