import {env} from "../../config/env.ts"
import type {Mailer} from "./ports/mailer.repository.ts"
import {generateResetPasswordEmail} from "../../infra/mail/templates/reset-password.ts"
import type { ResetPasswordInterface} from "./ports/reset-password.repository.ts"
import { NotFoundError } from "../../shared/errors/app-error.ts"
import { generateRefreshToken } from "../../utils/token.ts"
import { hasToken } from "../../utils/hash-token.ts"
import type{ ForgotPasswordInterface } from "./ports/forgotPassword.repository.ts"

export class ForgotPassword implements ForgotPasswordInterface{

    private readonly mailer : Mailer
    private readonly userResetPassword:ResetPasswordInterface
    constructor(
        userResetPassword:ResetPasswordInterface,
        mailer:Mailer
    ){
        this.userResetPassword=userResetPassword,
        this.mailer=mailer
    }
    
    async execute(email:string){
        const currentUser=  await this.userResetPassword.findByEmail(email)

        if(!currentUser){
            throw new NotFoundError("Falha ao enviar o Email tente novamente")
        }

        const token=generateRefreshToken()
        const tokenHash=  hasToken(token)

        const link=`${env.FRONTEND_URL}/reset-password?token=${token}`

        await this.userResetPassword.resetPasswordToken(
            currentUser.id,
            tokenHash,
            new Date(Date.now () + 1000 * 60 * 15)
        )

        const {subject,html,text} = generateResetPasswordEmail(link,15)

        try{
            await this.mailer.send({
                to:currentUser.email,
                subject,
                html,
                text

            })
        }catch(error){
            throw new Error ("Falha ao enviar o Email tente novamente")
        }
       
    }
}