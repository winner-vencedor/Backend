import {ConflitError} from "../../../shared/errors/app-error.ts"
import type{ ReviewMembershipRequestDto } from "../../../Dto/membership-request/review-membership-request.dto.ts"
import type { MembershipRequestRepository } from "./ports/membership-request.repository.ts"
import type { MembershipRequestResponseDto } from "../../../Dto/membership-request/membership-request-response.dto.ts"

export class reviewMembershipRequestService{
    private readonly membershipRequestRepository:MembershipRequestRepository
    constructor(membershipRequestRepository:MembershipRequestRepository){
        this.membershipRequestRepository = membershipRequestRepository
    }

    async reviewMembershipRequest(id:string,input:ReviewMembershipRequestDto):Promise<MembershipRequestResponseDto>{
        const reviewed= await this.membershipRequestRepository.review(id,input.status)

        if(!reviewed){
            throw new ConflitError("Não foi possível rever a candidatura. Verifique se o ID está correto.")
        }

        return {
            id:reviewed.id,
            status:reviewed.status,
            requestedAt:reviewed.requestedAt.toISOString(),
            reviewedAt:reviewed.reviewedAt ? reviewed.reviewedAt.toISOString() : null
        }
    }
}