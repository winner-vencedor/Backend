import { ResetPasswordService } from "../../services/auth/resetPassword.service.ts"
import type { FastifyRequest, FastifyReply } from "fastify"

type ResetPasswordBody={
    password:string,
    token:string
}
export class ResetPasswordController{
    private readonly resetPasswordService:ResetPasswordService

    constructor(resetPasswordService:ResetPasswordService){
        this.resetPasswordService= resetPasswordService

    }

    handle= async (request:FastifyRequest<{Body:ResetPasswordBody}>,reply:FastifyReply)=>{
        const  {password,token} = request.body

        await this.resetPasswordService.reset(password,token)

        return reply.status(200).send({message:"senha alterada com sucesso"})
    }
}