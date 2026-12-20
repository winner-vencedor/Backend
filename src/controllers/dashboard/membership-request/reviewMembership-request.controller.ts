import type { FastifyReply, FastifyRequest } from "fastify"
import type {reviewMembershipRequestService} from "../../../services/dashboard/membership-request/reviewMembershipRequest.service.ts"
import type {ReviewMembershipRequestDto} from "../../../Dto/membership-request/review-membership-request.dto.ts"


export class ReviewMembershipRequestController{
    private readonly reviewMembershipRequestService:reviewMembershipRequestService
    constructor(reviewMembershipRequestService:reviewMembershipRequestService){
        this.reviewMembershipRequestService=reviewMembershipRequestService
    }

    reviewMembershipRequest= async (request:FastifyRequest<{Params: {id:string},Body: ReviewMembershipRequestDto}>,reply:FastifyReply)=>{
        const result = await this.reviewMembershipRequestService.reviewMembershipRequest(request.params.id,request.body)
        return reply.status(200).send(result)
    }
}