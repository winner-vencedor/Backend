
import { db } from "../db/index.ts"


import { DrizzleMembershipRequestRepository } from "../repository/dashboard/membership-Request/membership-request.repository.ts"

import { CreateMembershipRequestService } from "../services/dashboard/membership-request/Create-membership-request.service.ts"
import { GetMembershipRequestStatusService } from "../services/dashboard/membership-request/get-membership-request-status.service.ts"
import { GetAllMembershipRequestService } from "../services/dashboard/membership-request/getAll-membership-request.service.ts"
import { GetRequestDetailsService } from "../services/dashboard/membership-request/getRequestDetails.service.ts"
import { reviewMembershipRequestService } from "../services/dashboard/membership-request/reviewMembershipRequest.service.ts"

import { CreateMembershipRequestController } from "../controllers/dashboard/membership-request/createMembership-request.controller.ts"
import { GetAllMembershipRequestController } from "../controllers/dashboard/membership-request/getAllMembership-request.controller.ts"
import { GetRequestDetailsController } from "../controllers/dashboard/membership-request/getMembershipDetails-request.controller.ts"
import { GetMembershipRequestStatusController } from "../controllers/dashboard/membership-request/getMembershipStatus-request.controller.ts"
import { ReviewMembershipRequestController } from "../controllers/dashboard/membership-request/reviewMembership-request.controller.ts"

export function createMemberShipRequestControllers(){
    const membershipRequest= new DrizzleMembershipRequestRepository(db)

    return {
        createMemberShipRequest:new CreateMembershipRequestController(
            new CreateMembershipRequestService(membershipRequest)
        ),

        getMemberShipRequestStatus:new GetMembershipRequestStatusController(
            new GetMembershipRequestStatusService(membershipRequest)
        ),

        getMemberShipRequestDetails:new GetRequestDetailsController( 
            new GetRequestDetailsService(membershipRequest)
        ),

        getAllMemberShipRequest:new GetAllMembershipRequestController(
            new GetAllMembershipRequestService(membershipRequest)
        ),

        reviewMembeShipRequest:new ReviewMembershipRequestController(
            new reviewMembershipRequestService(membershipRequest)
        )
        

    }

}