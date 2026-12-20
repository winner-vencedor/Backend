import type { FastifyReply, FastifyRequest } from "fastify"
import type {GetRequestDetailsService} from "../../../services/dashboard/membership-request/getRequestDetails.service.ts"

export class GetRequestDetailsController{
    private readonly getRequestDetailsService:GetRequestDetailsService
    constructor(getRequestDetailsService:GetRequestDetailsService){
        this.getRequestDetailsService=getRequestDetailsService
    }

    getRequestDetails= async (request:FastifyRequest<{Params: {id: string}}>,reply:FastifyReply)=>{
        const result = await this.getRequestDetailsService.getRequestDetails(request.params.id)
        return reply.status(200).send(result)
    }
}
