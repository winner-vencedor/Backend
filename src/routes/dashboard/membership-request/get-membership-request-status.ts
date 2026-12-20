import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {GetMembershipRequestStatusController} from "../../../controllers/dashboard/membership-request/getMembershipStatus-request.controller.ts"
import {membershipRequestResponseSchema} from "../../../lib/zod/membership-request/memberShipRequestResponse.ts"

type GetMembershipRequestStatusRouteOptions={
    controller:Pick<GetMembershipRequestStatusController,"getMembershipRequestStatus">
}

export const getMembershipRequestStatus:FastifyPluginAsyncZod<GetMembershipRequestStatusRouteOptions> = async (server,{controller})=>{
    server.get(
        "/membership-request/status",{
            preHandler:server.authenticated,
            schema:{
                tags:['membership-request'],
                summary:'get membership request status',
                response:{
                    200:membershipRequestResponseSchema.nullable().describe("Success")
                }
            }
        },
    
        controller.getMembershipRequestStatus
    )}
    
