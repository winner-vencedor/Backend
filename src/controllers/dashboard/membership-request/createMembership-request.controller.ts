import type{ FastifyReply, FastifyRequest } from "fastify"
import type { CreateMembershipRequestDtos } from "../../../Dto/membership-request/create-membership-request.dto.ts"
import type { CreateMembershipRequestService } from "../../../services/dashboard/membership-request/Create-membership-request.service.ts"

export class CreateMembershipRequestController{
    private readonly createMembershipRequestService:CreateMembershipRequestService
    constructor(createMembershipRequestService:CreateMembershipRequestService){
        this.createMembershipRequestService=createMembershipRequestService
    }

    createMembershipRequest= async (request:FastifyRequest<{Body: CreateMembershipRequestDtos}>,reply:FastifyReply)=>{
        const membershipRequest = await this.createMembershipRequestService.createMembershipRequest(
            request.user.sub,
            request.body,
        );

        return reply.status(201).send({
            ...membershipRequest,
            message:"Solicitação de associação criada com sucesso.",
        });
}
}