import {BadRequestError} from "../../shared/errors/app-error.ts"
import {hashPassword} from "../../utils/password.ts"
import type {ResetPasswordInterface} from "./ports/reset-password.repository.ts"
import {hasToken} from "../../utils/hash-token.ts"

export class ResetPasswordService{
    private readonly resetPassword:ResetPasswordInterface
    constructor(resetPassword:ResetPasswordInterface){
        this.resetPassword= resetPassword
}

    async reset(password:string,token:string){
        const tokenHash= hasToken(token)

        const resetToken= await this.resetPassword.findByTokenHash(tokenHash)

            if(!resetToken){
                throw new BadRequestError("token inválido")
            }

            if(resetToken.expiresAt < new Date()){
                throw new BadRequestError("token revogado")
            }

            const passwordHash= await hashPassword(password)

            const consumed= await this.resetPassword.consumePasswordResetToken(resetToken.id,resetToken.userId,passwordHash)

            if(!consumed){
                throw new BadRequestError("Token inválido ou expirado") 
            }
        

    }

}