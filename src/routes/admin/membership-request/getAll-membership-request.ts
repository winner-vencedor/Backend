import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {GetAllMembershipRequestController} from "../../../controllers/dashboard/membership-request/getAllMembership-request.controller.ts"
import {membershipRequestListResponseSchema} from "../../../lib/zod/membership-request/getAllmembershipResponse.ts"

type GetAllMembershipRequestRouteOptions={
    controller:Pick<GetAllMembershipRequestController,"getAllMembershipRequest">
}

export const getAllMembershipRequest:FastifyPluginAsyncZod<GetAllMembershipRequestRouteOptions> = async (server,{controller})=>{
    server.get("/membership-request/all",{
        preHandler:[server.authenticated,server.isAdmin],
        schema:{
            tags:['admin-membership-request'],
            summary:'get-all-memberShip-request',
            response:{
                200:membershipRequestListResponseSchema.describe("Success")
            }
        }
    },
controller.getAllMembershipRequest)
}
