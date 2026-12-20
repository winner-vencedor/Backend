import type {FastifyRequest,FastifyReply} from "fastify"
import type {UpdatePasswordService} from "../../../services/dashboard/profile/updatePassword.service.ts"
import type { UpdatePasswordBody } from "../../../services/dashboard/profile/ports/profile.repository.ts"

export class UpdatePasswordController{
    private readonly updatePasswordService:UpdatePasswordService
    constructor(updatePasswordService:UpdatePasswordService){
        this.updatePasswordService=updatePasswordService
    }

     updatePasswordProfile = async(request:FastifyRequest<{Body:UpdatePasswordBody}>,reply:FastifyReply)=>{
        const {password,newPassword} = request.body
        await this.updatePasswordService.updatePasswordProfile(password,newPassword,request.user.sub)

        return reply.status(200).send({message:"senha actualizada com sucesso"})
     }
}