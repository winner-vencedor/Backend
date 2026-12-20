import type { z } from "zod";
import type { membershipRequestListItemSchema } from "../../lib/zod/membership-request/getAllmembershipResponse.ts";

export type MembershipRequestListItemDto = z.infer<
  typeof membershipRequestListItemSchema
>;
