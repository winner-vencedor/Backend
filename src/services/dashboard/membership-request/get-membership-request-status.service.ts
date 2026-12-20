import type { MembershipRequestResponseDto } from "../../../Dto/membership-request/membership-request-response.dto.ts"
import type { MembershipRequestRepository } from "./ports/membership-request.repository.ts"

export class GetMembershipRequestStatusService{
    private readonly membershipRequestRepository: MembershipRequestRepository

    constructor(membershipRequestRepository: MembershipRequestRepository) {
        this.membershipRequestRepository = membershipRequestRepository
    }

    async getMembershipRequestStatus(userId: string):Promise<MembershipRequestResponseDto | null>{
        const latestRequest = await this.membershipRequestRepository.findLatestByUserId(userId)

        if(!latestRequest){
            return null
        }

            return {
                id: latestRequest.id,
                status: latestRequest.status,
                requestedAt: latestRequest.requestedAt.toISOString(),
                reviewedAt: latestRequest.reviewedAt ? latestRequest.reviewedAt.toISOString() : null
            }
        }   


}   
