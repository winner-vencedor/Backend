import type { z } from "zod";
import type { reviewMembershipRequestSchema } from "../../lib/zod/membership-request/reviewMemberShipRequest.ts";

export type ReviewMembershipRequestDto = z.infer<
  typeof reviewMembershipRequestSchema
>;