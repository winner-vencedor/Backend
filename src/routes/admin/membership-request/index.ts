import type {FastifyPluginAsyncZod} from "fastify-type-provider-zod"
import type {createMemberShipRequestControllers} from "../../../containers/membership-request.container.ts"

import {getMembershipRequestDetails} from "./get-membership-request-details.ts"
import {getAllMembershipRequest} from "./getAll-membership-request.ts"
import {reviewMembershiRequest} from "./review-membership-request.ts"

export type MemberShipRequestRoutesOptions={
    controllers:ReturnType<typeof createMemberShipRequestControllers>
}

export const AdminMemberShipRequestRoutes: FastifyPluginAsyncZod <MemberShipRequestRoutesOptions> = async (server,{controllers})=>{
    server.register(getMembershipRequestDetails,{
        controller:controllers.getMemberShipRequestDetails
    })


    server.register(getAllMembershipRequest,{
        controller:controllers.getAllMemberShipRequest
    })

    server.register(reviewMembershiRequest,{
        controller:controllers.reviewMembeShipRequest
    })
} 