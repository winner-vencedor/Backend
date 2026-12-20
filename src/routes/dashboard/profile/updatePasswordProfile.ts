import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {UpdatePasswordController} from "../../../controllers/dashboard/profile/updatePassword.controller.ts"
import {updateProfile} from "../../../lib/zod/profile/updateprofile.ts"
import {z} from "zod"

type UpdatePasswordRouteOption={
    controller:Pick<UpdatePasswordController,"updatePasswordProfile">
}

export const UpdatePassword:FastifyPluginAsyncZod<UpdatePasswordRouteOption> = async(server,{controller})=>{
    server.put("/password-security",{
        preHandler:server.authenticated,
        schema:{
            tags:['profile'],
            summary:'password and security route',
            body:updateProfile,
            response:{
                200:z.object({
                    message:z.string()
                }).describe("Sucess"),
                404:z.object({
                    message:z.string()
                }).describe("Not Found")
            }
        }
    },
    controller.updatePasswordProfile
    )
}
