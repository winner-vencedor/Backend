import type { FastifyReply, FastifyRequest } from "fastify"
import type { GetMembershipRequestStatusService } from "../../../services/dashboard/membership-request/get-membership-request-status.service.ts"

export class GetMembershipRequestStatusController{
    private readonly getMembershipRequestStatusService:GetMembershipRequestStatusService
    constructor(getMembershipRequestStatusService:GetMembershipRequestStatusService){
        this.getMembershipRequestStatusService=getMembershipRequestStatusService
    }

    getMembershipRequestStatus= async (request:FastifyRequest,reply:FastifyReply)=>{
        const result =await this.getMembershipRequestStatusService.getMembershipRequestStatus(request.user.sub)

        return reply.status(200).send(result)
}
}