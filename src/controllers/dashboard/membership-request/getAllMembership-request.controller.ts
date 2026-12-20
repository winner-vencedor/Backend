import type{FastifyRequest,FastifyReply} from "fastify"
import type {GetAllMembershipRequestService} from "../../../services/dashboard/membership-request/getAll-membership-request.service.ts" 

export class GetAllMembershipRequestController{
    private readonly getAllMembershipRequestService:GetAllMembershipRequestService
    constructor(getAllMembershipRequestService:GetAllMembershipRequestService){
        this.getAllMembershipRequestService=getAllMembershipRequestService
    }
        getAllMembershipRequest= async (_request:FastifyRequest,reply:FastifyReply)=>{
        const result = await this.getAllMembershipRequestService.getAllMembershipRequest()
        return reply.status(200).send(result)
    }
}