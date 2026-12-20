import type { z } from "zod";
import type { membershipRequestResponseSchema } from "../../lib/zod/membership-request/memberShipRequestResponse.ts";

export type MembershipRequestResponseDto = z.infer<
  typeof membershipRequestResponseSchema
>;