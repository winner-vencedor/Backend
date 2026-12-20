import type { MembershipRequestRepository } from "./ports/membership-request.repository.ts";
import type { MembershipRequestListItemDto } from "../../../Dto/membership-request/membership-request-list-item.dto.ts";

export class GetAllMembershipRequestService{
    private readonly membershipRequestRepository:MembershipRequestRepository
    constructor(membershipRequestRepository:MembershipRequestRepository){
        this.membershipRequestRepository=membershipRequestRepository
    }

    async getAllMembershipRequest(): Promise<MembershipRequestListItemDto[]> {
        const records = await this.membershipRequestRepository.findAllPending();
        return records.map((record) => ({
            ...record,
            requestedAt: record.requestedAt.toISOString(),
            reviewedAt: record.reviewedAt?.toISOString() ?? null,
        }));
    }
}