import {ConflitError} from "../../../shared/errors/app-error.ts"
import type{MembershipRequestResponseDto} from "../../../Dto/membership-request/membership-request-response.dto.ts"
import type {CreateMembershipRequestDtos} from "../../../Dto/membership-request/create-membership-request.dto.ts"
import type { MembershipRequestRepository } from "./ports/membership-request.repository.ts"


export class CreateMembershipRequestService{
        private readonly membershipRequestRepository:MembershipRequestRepository
    constructor(membershipRequestRepository:MembershipRequestRepository){
        this.membershipRequestRepository = membershipRequestRepository
    }

    async createMembershipRequest(userId:string,input:CreateMembershipRequestDtos):Promise<MembershipRequestResponseDto>{
        const pendingRequest= await this.membershipRequestRepository.findPendingByUserId(userId)

        if(pendingRequest){
            throw new ConflitError("Já existe uma candidatura pendente para este utilizador.")
        }
        const membershipRequest= await this.membershipRequestRepository.create(userId,input)
        return {
            id:membershipRequest.id,
            status:membershipRequest.status,
            requestedAt:membershipRequest.requestedAt.toISOString(),
            reviewedAt:membershipRequest.reviewedAt ? membershipRequest.reviewedAt.toISOString() : null
        }
    }
}