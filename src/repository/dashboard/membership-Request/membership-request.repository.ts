import type {db} from "../../../db/index.ts"
import {eq,desc,and} from "drizzle-orm"
import type {MembershipRequestRepository} from "../../../services/dashboard/membership-request/ports/membership-request.repository.ts"
import {MembersShipRequest} from "../../../db/schema/Members-ShipRequest.ts"
import {user} from "../../../db/schema/user.ts"
import type { CreateMembershipRequestDtos } from "../../../Dto/membership-request/create-membership-request.dto.ts"
import { playerProfile } from "../../../db/schema/player-profile.ts"

export class DrizzleMembershipRequestRepository implements MembershipRequestRepository{
    private readonly database : typeof db

    constructor(database : typeof db){
        this.database= database
    }

    async create(userId: string, input: CreateMembershipRequestDtos) {
        const [record] = await this.database.insert(MembersShipRequest).values({
            userId,
            position:input.position,
            height:input.height,
            weight:input.weight,
            preferredFoot:input.preferredFoot,
        }).returning({
            id:MembersShipRequest.id,
            status:MembersShipRequest.Status,
            requestedAt:MembersShipRequest.requestedAt,
            reviewedAt:MembersShipRequest.reviewedAt
        })

        if(!record){
            throw new Error("Não foi possível criar a solicitação de associação.")
        }

        return record ;
    }

    async findById(id:string){
         const [record]= await this.database.select({
            id:MembersShipRequest.id,
            status:MembersShipRequest.Status,
            requestedAt:MembersShipRequest.requestedAt,
            reviewedAt:MembersShipRequest.reviewedAt,
            userId:MembersShipRequest.userId,
            name:user.name,
            email:user.email,
            phone:user.phone,
            position:MembersShipRequest.position,
            height:MembersShipRequest.height,
            weight:MembersShipRequest.weight,
            preferredFoot:MembersShipRequest.preferredFoot
        }).from(MembersShipRequest).innerJoin(user,eq(MembersShipRequest.userId,user.id)).where(eq(MembersShipRequest.id,id)).limit(1)
        
        return record ?? null

    }

    async findLatestByUserId(userId: string) {
        const [record] = await this.database.select({
            id:MembersShipRequest.id,
            status:MembersShipRequest.Status,
            requestedAt:MembersShipRequest.requestedAt,
            reviewedAt:MembersShipRequest.reviewedAt
        }).from(MembersShipRequest).
        where(eq(MembersShipRequest.userId,userId)).orderBy(desc(MembersShipRequest.requestedAt)).limit(1)
        
        return record ?? null
}

async findPendingByUserId(userId: string){
    const [record] = await this.database.select({
        id:MembersShipRequest.id,
        status:MembersShipRequest.Status,
        requestedAt:MembersShipRequest.requestedAt,
        reviewedAt:MembersShipRequest.reviewedAt
    }).from(MembersShipRequest).where(and(
        eq(MembersShipRequest.userId,userId),
        eq(MembersShipRequest.Status,"PENDING")
        )).limit(1)
    
    return record ?? null
}

async review(id:string,status:"APPROVED" | "REJECT"){

    return await this.database.transaction(async (tx)=>{
        const [request]= await tx.update(MembersShipRequest).
        set({
            Status:status,
            reviewedAt:new Date()
        }).where(and(
            eq(MembersShipRequest.id,id),
            eq(MembersShipRequest.Status,"PENDING"))).
    returning({
        id:MembersShipRequest.id,
        userId:MembersShipRequest.userId,
        status:MembersShipRequest.Status,
        requestedAt:MembersShipRequest.requestedAt,
        reviewedAt:MembersShipRequest.reviewedAt,
        position:MembersShipRequest.position,
        height:MembersShipRequest.height,
        weight:MembersShipRequest.weight,
        preferredFoot:MembersShipRequest.preferredFoot
    })

        if(!request) return null


        if(status=== "APPROVED"){
           const [updateUser] = await tx.update(user).set({
            role:"PLAYER"
           }).where(eq(user.id,request.userId)).returning({id:user.id})

           if(!updateUser){
            throw new Error("Não foi possível atualizar o usuário para o papel de jogador.")
           }

           await tx.insert(playerProfile).values({
            userId:request.userId,
            position:request.position,
            height:request.height,
            weight:request.weight,
            preferredFoot:request.preferredFoot
           })
        }

        return request ?? null 

})

}

async findAllPending(){
    const records = await this.database.select({
        id:MembersShipRequest.id,
        userId:MembersShipRequest.userId,
        status:MembersShipRequest.Status,
        requestedAt:MembersShipRequest.requestedAt,
        reviewedAt:MembersShipRequest.reviewedAt,
        name:user.name,
        email:user.email,
        phone:user.phone,
        position:MembersShipRequest.position,
        height:MembersShipRequest.height,
        weight:MembersShipRequest.weight,
        preferredFoot:MembersShipRequest.preferredFoot
    }).from(MembersShipRequest)
    .innerJoin(user,eq(MembersShipRequest.userId,user.id))
    .where(eq(MembersShipRequest.Status,"PENDING"))
    return records
}
}