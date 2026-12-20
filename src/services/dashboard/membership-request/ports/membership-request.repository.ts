import type { CreateMembershipRequestDtos } from "../../../../Dto/membership-request/create-membership-request.dto.ts"

type MembershipRequestRecord={
    id:string,
    status:"PENDING" | "APPROVED" | "REJECT",
    requestedAt:Date,
    reviewedAt:Date | null
}

type MembershipRequestDetailsRecord = MembershipRequestRecord & {
  userId: string,
  name: string,
  email: string,
  phone: string,
  position: "GOALKEEPER" | "DEFENDER" | "MIDFIELDER" | "FORWARD"
  height: number
  weight: number
  preferredFoot: "LEFT" | "RIGHT" | "BOTH"
}


export interface MembershipRequestRepository{
    create(userId:string, input:CreateMembershipRequestDtos):Promise<MembershipRequestRecord>,
    findById(id:string):Promise<MembershipRequestDetailsRecord | null>,
    findLatestByUserId(userId:string):Promise<MembershipRequestRecord | null>,
    findPendingByUserId(userId:string):Promise<MembershipRequestRecord | null>,
    findAllPending():Promise<MembershipRequestDetailsRecord[]>,
    review(id:string, status:"APPROVED" | "REJECT"):Promise<MembershipRequestRecord | null>
}