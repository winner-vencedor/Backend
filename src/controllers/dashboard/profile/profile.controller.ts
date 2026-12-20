import type{FastifyRequest,FastifyReply} from "fastify"
import type {ProfileService} from "../../../services/dashboard/profile/profile.service.ts"

export class ProfileController{
    private readonly profileService:ProfileService
    constructor( profileService:ProfileService){
        this.profileService=profileService
    }

    getProfile= async (request:FastifyRequest,reply:FastifyReply)=>{
        const profile= await this.profileService.getProfile(request.user.sub,)

        return reply.status(200).send(profile)
    }
}