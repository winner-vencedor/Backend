import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {CreateMembershipRequestController} from "../../../controllers/dashboard/membership-request/createMembership-request.controller.ts"
import {createMembershipRequestSchema} from "../../../lib/zod/membership-request/createMembershipRequest.ts"
import {createMembershipRequestResponseSchema} from "../../../lib/zod/membership-request/memberShipRequestResponse.ts"
import {z} from "zod"

type CreateMembershipRequestRouteOptions={
    controller:Pick<CreateMembershipRequestController,"createMembershipRequest">
}

export const createMembershipRequest:FastifyPluginAsyncZod<CreateMembershipRequestRouteOptions> = async (server,{controller})=>{
    server.post(
        "/create-membership-request",
        {
            preHandler:server.authenticated,
            schema:{
                tags:['membership-request'],
                summary:'Create memberShip request',
                body:createMembershipRequestSchema,
                response:{
                    201:createMembershipRequestResponseSchema.describe("Success"),
                    409:z.object({
                        message:z.string()
                    }).describe("Conflict")
                }
            }
        } ,
        controller.createMembershipRequest)

    }