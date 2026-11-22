import {NotFoundError} from "../../../shared/errors/app-error.ts"
import type {ProfileResponseDto} from "../../../Dto/dashboard/home/response-profile.dto.ts"
import type {ProfileRepository} from "../home/ports/profile.interface.ts"

export class ProfileService{
    private readonly profileRepository:ProfileRepository
    constructor( profileRepository:ProfileRepository){
        this.profileRepository=profileRepository
    }

    async getProfile (userId:string):Promise<ProfileResponseDto>{
        const profile= await this.profileRepository.findByUserId(userId)

        if(!profile){
            throw new NotFoundError("Perfil") 
        }
        return{
            id:profile.id,
            name:profile.name,
            email:profile.email,
            phone:profile.phone,
            gender:profile.gender,
            role:profile.role,
            createdAt:profile.createdAt.toISOString()
        }
    }
    
}