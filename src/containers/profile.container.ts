import {db} from "../db/index.ts"

import {ProfileController} from "../controllers/dashboard/profile/profile.controller.ts"
import {UpdatePasswordController} from "../controllers/dashboard/profile/updatePassword.controller.ts"

import {DrizzleProfileRepository} from "../repository/dashboard/profile/profile.repositorie.ts"

import {ProfileService} from "../services/dashboard/profile/profile.service.ts"
import {UpdatePasswordService} from "../services/dashboard/profile/updatePassword.service.ts"


export function createProfileController(){
    const profile= new DrizzleProfileRepository(db)

    return {
        getUserProfile: new ProfileController(
            new ProfileService(profile)
        ),

        updateUserProfilePassword: new UpdatePasswordController(
            new UpdatePasswordService(profile)
        )
    }
}