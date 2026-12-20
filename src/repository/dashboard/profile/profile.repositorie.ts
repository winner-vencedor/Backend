import {eq} from "drizzle-orm"
import {db} from "../../../db/index.ts"
import { user } from "../../../db/schema/user.ts"
import type {ProfileRecord, ProfileRepository, UpdatePasswordRecord} from "../../../services/dashboard/profile/ports/profile.repository.ts"

export class DrizzleProfileRepository implements ProfileRepository{
    private readonly database:typeof db
    constructor(
         database:typeof db
    ){
        this.database=database
    }
    
   async  findByUserId(userId: string): Promise<ProfileRecord | null> {
        const [profile]= await this.database.select({
            id:user.id,
            name:user.name,
            email:user.email,
            phone:user.phone,
            gender:user.gender,
            role:user.role,
            createdAt:user.createdAt
        })
        .from(user)
        .where(
            eq(user.id,userId)
        ).limit(1)

            return profile ?? null
    }

    async findByPassword(userId:string): Promise< UpdatePasswordRecord | null> {
       const [users]=  await this.database.select({
            id:user.id,
            password:user.password,
        }).from(user).where(
            eq(user.id,userId)
        ).limit(1)
            return users ?? null
    }

    async updatePassword(newPasswordHash: string,userId:string): Promise<void> {
        await this.database.update(user).set({
            password:newPasswordHash
        }).where(
            eq(user.id,userId)
        )
    }

}