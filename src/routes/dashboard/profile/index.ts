import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import type { createProfileController } from "../../../containers/profile.container.ts"

import { GetProfile } from "./getProfile.ts"
import { UpdatePassword } from "./updatePasswordProfile.ts"


type ProfileRoutesOptions={
    controllers:ReturnType< typeof createProfileController >
}

export const ProfileRoutes:FastifyPluginAsyncZod<ProfileRoutesOptions> = async (server,{controllers})=>{
    server.register(GetProfile,{
        controller:controllers.getUserProfile
    })

    server.register(UpdatePassword,{
        controller:controllers.updateUserProfilePassword
    })
    
}