import {NotFoundError} from "../../../shared/errors/app-error.ts"
import type {MembershipRequestRepository} from "./ports/membership-request.repository.ts"
import type {MembershipDetaisResponseDto} from "../../../Dto/membership-request/membershiptDetailsResponse.dto.ts"

export class GetRequestDetailsService{
    private readonly membershipRequestRepository: MembershipRequestRepository
    
    constructor(membershipRequestRepository: MembershipRequestRepository) {
        this.membershipRequestRepository = membershipRequestRepository
    }

    async getRequestDetails(id: string):Promise<MembershipDetaisResponseDto>{
        const record = await this.membershipRequestRepository.findById(id)
        if(!record){
            throw new NotFoundError("Candidatura não encontrada.")
        }
        return{
            id: record.id,
            status: record.status,
            requestedAt: record.requestedAt.toISOString(),
            reviewedAt: record.reviewedAt ? record.reviewedAt.toISOString() : null,
            application:{
                userId: record.userId,
                name: record.name,
                email: record.email,
                phone: record.phone
            },
            playerDetails:{
                position: record.position,
                height: record.height,
                weight: record.weight,
                preferredFoot: record.preferredFoot
            }
        }
    }
}