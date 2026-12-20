import type { z } from "zod";
import type { membershipDetailsResponseSchema } from "../../lib/zod/membership-request/memberShipDetaisResponse.ts";

export type MembershipDetaisResponseDto = z.infer<
  typeof membershipDetailsResponseSchema
>;