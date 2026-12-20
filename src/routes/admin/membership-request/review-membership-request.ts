import {z} from "zod"
import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {ReviewMembershipRequestController} from "../../../controllers/dashboard/membership-request/reviewMembership-request.controller.ts"
import  {reviewMembershipRequestSchema} from "../../../lib/zod/membership-request/reviewMemberShipRequest.ts"
import {membershipRequestResponseSchema} from "../../../lib/zod/membership-request/memberShipRequestResponse.ts"

type ReviewMembershipRequestRouteOptions={
    controller:Pick<ReviewMembershipRequestController,"reviewMembershipRequest">
}

export const reviewMembershiRequest:FastifyPluginAsyncZod<ReviewMembershipRequestRouteOptions> = async (server,{controller})=>{
    server.patch("/membership-request/review/:id",{
        preHandler:[server.authenticated,server.isAdmin],
        schema:{
            tags:['admin-membership-request'],
            summary:'review-membership-request',
            params:z.object({
                id:z.string().uuid()
            }),
            body:reviewMembershipRequestSchema,
            response:{
                200:membershipRequestResponseSchema.describe("Success"),
                409:z.object({
                    message:z.string()
                }).describe("Conflict")
            }
        }
    },
    controller.reviewMembershipRequest
)
}