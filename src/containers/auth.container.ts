import type { FastifyInstance } from "fastify"

import { db } from "../db/index.ts"
import { NodemailerMailer } from "../infra/mail/nodemailer-mailer.ts"

import { UserRepository } from "../repository/auth/user.repository.ts"
import { RefreshTokenRepository } from "../repository/auth/refresh-token.repository.ts"
import { ResetPasswords } from "../repository/auth/reset-password.repository.ts"

import { UserRegisterService } from "../services/auth/register.service.ts"
import { LoginService } from "../services/auth/login.service.ts"
import { RefreshTokenService } from "../services/auth/refresh.service.ts"
import { UserLogoutService } from "../services/auth/logout.service.ts"
import { ForgotPassword as ForgotPasswordService } from "../services/auth/forgot-password.service.ts"
import { ResetPasswordService } from "../services/auth/resetPassword.service.ts"

import { RegisterController } from "../controllers/auth/register.controller.ts"
import { loginController as LoginController } from "../controllers/auth/login.controller.ts"
import { refreshTokenController as RefreshController } from "../controllers/auth/refresh.controller.ts"
import { logoutController as LogoutController } from "../controllers/auth/logout.controller.ts"
import { ForgotPassword as ForgotPasswordController } from "../controllers/auth/forgot-password.controller.ts"
import { ResetPasswordController } from "../controllers/auth/reset-password.controller.ts"

import { createAccessToken } from "../utils/token.ts"

export function createAuthControllers(server: FastifyInstance) {
  const users = new UserRepository(db)
  const refreshTokens = new RefreshTokenRepository(db)
  const passwordReset = new ResetPasswords(db)

  return {
    register: new RegisterController(
      new UserRegisterService(users),
    ),

    login: new LoginController(
      new LoginService(
        users,
        refreshTokens,
        (email, userId, role) =>
          createAccessToken(server, email, userId, role),
      ),
    ),

    refresh: new RefreshController(
      new RefreshTokenService(
        refreshTokens,
        (email, userId, role) =>
          createAccessToken(server, email, userId, role),
      ),
    ),

    logout: new LogoutController(
      new UserLogoutService(refreshTokens),
    ),

    forgotPassword: new ForgotPasswordController(
      new ForgotPasswordService(passwordReset, new NodemailerMailer()),
    ),

    resetPassword: new ResetPasswordController(
      new ResetPasswordService(passwordReset),
    ),
  }
} 