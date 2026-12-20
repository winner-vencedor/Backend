import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {MemberShipRequestRoutesOptions} from "../../admin/membership-request/index.ts"

import {createMembershipRequest} from "./create-membership-request.ts"
import {getMembershipRequestStatus} from "./get-membership-request-status.ts"


export const UserMemberShipRequestRoutes:FastifyPluginAsyncZod <MemberShipRequestRoutesOptions> = async (server,{controllers})=>{
    server.register(createMembershipRequest,{
        controller:controllers.createMemberShipRequest
    })

    server.register(getMembershipRequestStatus,{
        controller:controllers.getMemberShipRequestStatus
    })
}