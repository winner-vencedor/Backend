import type { FastifyRequest, FastifyReply } from "fastify";
import type { ForgotPasswordInterface, body } from "../../services/auth/ports/forgotPassword.repository.ts";

export class ForgotPassword {
    private readonly forgotPassword:ForgotPasswordInterface
    constructor(forgotPassword:ForgotPasswordInterface){
        this.forgotPassword=forgotPassword
    }

    handle= async (request:FastifyRequest<{Body:body}>,reply:FastifyReply)=>{
        await this.forgotPassword.execute(request.body.email)


        return reply.status(200).send({message:"Email de recuperação de senha enviado com sucesso"})
    }

}