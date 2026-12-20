import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {ProfileController} from "../../../controllers/dashboard/profile/profile.controller.ts"
import {z} from "zod"
import { getProfileResponse } from "../../../lib/zod/profile/getProfile.ts"

type ProfileRouteOption={
    controller:Pick<ProfileController,"getProfile">
}

export const GetProfile:FastifyPluginAsyncZod<ProfileRouteOption> =async(server,{controller})=>{
    server.get("/get-profile",{
        preHandler:server.authenticated,
        schema:{
            tags:['profile'],
            summary:'get user profile data',
            response:{
                200:getProfileResponse.describe("Sucess"),
                404:z.object({
                    message:z.string()
                }).describe("Not Found")
            }
        }
    },
    controller.getProfile
)
}